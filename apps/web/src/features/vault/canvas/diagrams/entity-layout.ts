import type { ElkNode, ElkPort } from "elkjs/lib/elk-api.js";
import { arranged, edgeOf, withRoutes } from "./elk-layout.js";
import type { EntityModel, Relation, RelationEnd } from "./entities.js";
import { lineLook, tableSize } from "./measure.js";
import { TABLE, type LineTie, type Scene, type SceneLine } from "./scene.js";
import type { Settings } from "./settings.js";

const PORT = "\n";

function tieOf({ entity, attribute }: RelationEnd, model: EntityModel): LineTie {
  const rows = model.entities.find(({ key }) => key === entity)?.attributes ?? [];
  const row = rows.findIndex(({ name }) => name === attribute);
  if (row < 0) {
    return { key: entity };
  }
  return { key: entity, row };
}

// One is written as 1 and many as N, or drawn as the foot of a crow.
function marksOf({ connector }: Relation, notation: Settings["notation"]) {
  const many = [connector.end, connector.start];
  if (notation === "chen") {
    const [from = "", to = ""] = many.map((is) => ["1", "N"][Number(is)] ?? "");
    const notes: [string, string] = [from, to];
    return { start: "none" as const, end: "none" as const, notes };
  }
  const [start = "one", end = "one"] = many.map((is) => (["one", "many"] as const)[Number(is)]);
  return { start, end };
}

export async function layoutEntities(model: EntityModel): Promise<Scene> {
  const sized = new Map(model.entities.map((entity) => [entity.key, tableSize(entity)]));
  const portOf = (tie: LineTie | undefined, side: string) =>
    [tie?.key, String(tie?.row ?? -1), side].join(PORT);
  const children = [...sized.values()].map(({ key, width, height, rows = [] }): ElkNode => {
    const ports = [-1, ...rows.keys()].flatMap((row): ElkPort[] => {
      const y = TABLE.head / 2 + (row + 1) * TABLE.row + Math.min(0, row) * -4;
      return [
        { id: portOf({ key, row }, "in"), x: 0, y },
        { id: portOf({ key, row }, "out"), x: width, y },
      ];
    });
    const layoutOptions = { "elk.portConstraints": "FIXED_POS" };
    return { id: key, width, height, ports, layoutOptions };
  });
  const lines = model.relations.map((relation): SceneLine => ({
    id: relation.id,
    from: tieOf(relation.from, model),
    to: tieOf(relation.to, model),
    route: "elbow",
    label: relation.label,
    dashed: relation.connector.dashed,
    color: relation.color,
    wrap: true,
    ...marksOf(relation, model.settings.notation),
  }));
  const look = lineLook(model.entities[0]?.look, true);
  const edges = lines.map((line) =>
    edgeOf(line, look, portOf(line.from, "out"), portOf(line.to, "in")),
  );
  const done = await arranged(children, edges, "right");
  const blocks = (done.children ?? []).flatMap(({ id, x = 0, y = 0 }) => {
    const block = sized.get(id);
    if (!block) {
      return [];
    }
    return [{ ...block, x, y }];
  });
  const drawn = withRoutes(lines, done.edges);
  return { frames: [], blocks, lines: drawn, bars: [], legend: model.legend, loose: true };
}
