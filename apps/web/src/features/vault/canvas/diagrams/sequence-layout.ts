import { wordsSize } from "./measure.js";
import type { Area, Scene, SceneBlock, SceneLine } from "./scene.js";
import { LOOP, messagesIn, placeColumns, wordsLook } from "./sequence-columns.js";
import type { Message, SequenceBlock, SequenceModel, Step } from "./sequence.js";

const HEAD = 44;
const STEP = 26;
const BLOCK = { side: 18, top: 34, bottom: 14 };
const BAR = 10;

// How many blocks deep the blocks in these steps go.
function depthOf(steps: Step[]): number {
  return Math.max(
    0,
    ...steps.map((step) => {
      if (step.kind !== "block") {
        return 0;
      }
      return depthOf(step.steps) + 1;
    }),
  );
}

export function layoutSequence(model: SequenceModel): Scene {
  const { columns, steps, settings, legend } = model;
  const look = wordsLook(columns[0]?.look);
  const { middles, widths } = placeColumns(model, look);
  const scene: Scene = {
    frames: [],
    blocks: [],
    lines: [],
    bars: [],
    words: [],
    legend,
    loose: false,
  };
  const headHeight = Math.max(
    HEAD,
    ...columns.map((column) => wordsSize(column.look.label, column.look).height + 20),
  );
  const busy = new Map<string, number[]>();
  let y = headHeight + 12;
  let counted = 0;

  const middleOf = (key: string) => middles.get(key) ?? 0;
  const numbers = (prefix: string, count: number) => {
    if (settings.autoNumber === "off") {
      return "";
    }
    if (settings.autoNumber === "nested") {
      return `${prefix}${String(count)}. `;
    }
    counted += 1;
    return `${String(counted)}. `;
  };

  function addMessage({ from, to, connector, label, color }: Message, number: string) {
    const words = `${number}${label}`;
    const { width, height } = wordsSize(words, look, 220);
    const [a, b] = [middleOf(from), middleOf(to)];
    const line: SceneLine = {
      id: `message:${String(scene.lines.length)}`,
      route: "elbow",
      label: words,
      start: "none",
      end: "none",
      dashed: connector.dashed,
      color,
      wrap: true,
    };
    if (connector.start) {
      line.start = "arrow";
    }
    if (connector.end) {
      line.end = "arrow";
    }
    const edge = (key: string) => (BAR / 2) * Number((busy.get(key)?.length ?? 0) > 0);
    y += height + 12;
    if (from === to) {
      const start = a + edge(from);
      line.points = [
        { x: start, y },
        { x: start + LOOP, y },
        { x: start + LOOP, y: y + 22 },
        { x: start, y: y + 22 },
      ];
      line.labelAt = { x: start + LOOP + 8 + width / 2, y: y + 11 };
      scene.words?.push({ x: start + LOOP + 8, y: y + 11 - height / 2, width, height });
      y += 22 + STEP / 2;
      scene.lines.push(line);
      return;
    }
    const way = Math.sign(b - a);
    line.points = [
      { x: a + way * edge(from), y },
      { x: b - way * edge(to), y },
    ];
    line.labelAt = { x: (a + b) / 2, y: y - height / 2 - 5 };
    y += STEP / 2;
    scene.lines.push(line);
  }

  // From the first to the last column that these steps use.
  function reachOf(inside: Step[]): Area {
    const used = messagesIn(inside).flatMap(({ from, to, label }) => {
      if (from === to) {
        // The words next to it stay inside too.
        return [middleOf(from), middleOf(from) + LOOP + wordsSize(label, look, 220).width];
      }
      return [middleOf(from), middleOf(to)];
    });
    if (used.length === 0) {
      used.push(...middles.values());
    }
    const side = BLOCK.side * (depthOf(inside) + 1) + 24;
    const x = Math.min(...used) - side;
    return { x, y, width: Math.max(...used) + side - x, height: 0 };
  }

  function addBlock(block: SequenceBlock, reach: Area, prefix: string, isLast: boolean) {
    if (!block.follows) {
      y += 14;
    }
    const top = y;
    const { type, label, icon, color } = block;
    const name = `${type}:${String(scene.frames.length)}`;
    const place = scene.frames.length;
    scene.frames.push({
      ...reach,
      key: name,
      kind: "part",
      look: { ...look, label, icon, color, effect: "plain" },
      tag: type,
      dashed: block.follows,
    });
    y += BLOCK.top;
    addSteps(block.steps, prefix);
    y += BLOCK.bottom;
    const frame = scene.frames[place];
    if (frame) {
      scene.frames[place] = { ...frame, y: top, height: y - top };
    }
    if (isLast) {
      y += 6;
    }
  }

  function addSteps(all: Step[], prefix: string) {
    let count = 0;
    let reach: Area = { x: 0, y: 0, width: 0, height: 0 };
    all.forEach((step, index) => {
      if (step.kind === "message") {
        count += 1;
        addMessage(step, numbers(prefix, count));
        return;
      }
      if (step.kind === "block") {
        if (!step.follows) {
          count += 1;
          reach = reachOf(chainFrom(all, index));
        }
        addBlock(step, reach, `${prefix}${String(count)}.`, !follows(all[index + 1]));
        return;
      }
      mark(step.kind, step.column);
    });
  }

  function mark(kind: "activate" | "deactivate", column: string) {
    const started = busy.get(column) ?? [];
    if (kind === "activate") {
      // From the message that made it busy.
      busy.set(column, [...started, y - STEP / 2]);
      return;
    }
    const from = started.at(-1);
    if (from !== undefined) {
      busy.set(column, started.slice(0, -1));
      addBar(column, from, started.length - 1);
    }
  }

  function addBar(column: string, from: number, deep: number) {
    const x = middleOf(column) - BAR / 2 + deep * 4;
    const height = Math.max(12, y - STEP / 2 - from);
    const color = columns.find(({ key }) => key === column)?.look.color;
    scene.bars.push({ x, y: from, width: BAR, height, color });
  }

  addSteps(steps, "");
  // Whoever is still busy at the end stays so.
  busy.forEach((started, column) => {
    started.forEach((from, deep) => {
      addBar(column, from, deep);
    });
  });
  y += STEP;
  columns.forEach(({ key, look: own }, index) => {
    const width = widths[index] ?? 0;
    const x = middleOf(key) - width / 2;
    const head: SceneBlock = { key, kind: "head", look: own, x, y: 0, width, height: headHeight };
    scene.blocks.push(head, { ...head, key: `${key}\nend`, y });
    scene.lines.unshift({
      id: `column:${key}`,
      route: "straight",
      points: [
        { x: middleOf(key), y: headHeight },
        { x: middleOf(key), y },
      ],
      label: "",
      start: "none",
      end: "none",
      dashed: false,
      color: own.color,
      faint: true,
    });
  });
  return scene;
}

const follows = (step: Step | undefined) => step?.kind === "block" && step.follows;

// A block with everything that goes on from it.
function chainFrom(all: Step[], index: number): Step[] {
  const chain = [all[index]];
  for (let next = index + 1; follows(all[next]); next += 1) {
    chain.push(all[next]);
  }
  return chain.filter((step) => step !== undefined);
}
