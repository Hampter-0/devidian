import type { CanvasColor } from "@devidian/shared";
import { readConnections, type Connector } from "./connections.js";
import { readLegend, type Legend } from "./legend.js";
import { colorNamed, lookOf, type Look } from "./looks.js";
import { plain, readCode, splitAt, withProps, type Problem, type Statement } from "./read-code.js";
import { defaultsOf, readSetting, type Settings } from "./settings.js";

export interface Attribute {
  name: string;
  type: string;
  more: string;
}

export interface Entity {
  key: string;
  look: Look;
  attributes: Attribute[];
}

export interface RelationEnd {
  entity: string;
  attribute?: string;
}

export interface Relation {
  id: string;
  from: RelationEnd;
  to: RelationEnd;
  label: string;
  connector: Connector;
  color?: CanvasColor;
}

export interface EntityModel {
  entities: Entity[];
  relations: Relation[];
  settings: Settings;
  legend?: Legend;
  problems: Problem[];
}

// The parts of a row, where a type in quotes or with brackets stays whole.
const words = (text: string) => text.match(/"[^"]*"|(?:[^\s"(]|\([^)]*\))+/g) ?? [];

function readAttribute({ text }: Statement): Attribute {
  const [name = "", type = "", ...more] = words(text);
  return { name: plain(name), type: plain(type), more: more.join(" ") };
}

function readEnd(name: string): RelationEnd {
  const [entity = "", ...rest] = splitAt(name, ".");
  if (rest.length === 0) {
    return { entity: plain(entity) };
  }
  return { entity: plain(entity), attribute: plain(rest.join(".")) };
}

export function readEntities(code: string): EntityModel {
  const { statements, problems } = readCode(code);
  const settings = defaultsOf("entities");
  const entities = new Map<string, Entity>();
  const relations: Relation[] = [];
  let legend: Legend | undefined;

  function mention({ entity, attribute }: RelationEnd) {
    const known = entities.get(entity) ?? {
      key: entity,
      look: lookOf(entity, {}, settings),
      attributes: [],
    };
    entities.set(entity, known);
    if (attribute && !known.attributes.some(({ name }) => name === attribute)) {
      known.attributes.push({ name: attribute, type: "", more: "" });
    }
  }

  function readEntity({ text, body = [], line }: Statement) {
    const { name, props } = withProps(text);
    if (!name) {
      problems.push({ line, text: "This table needs a name before the {" });
      return;
    }
    if (entities.has(name)) {
      problems.push({ line, text: `${name} is there twice` });
      return;
    }
    const attributes = body.map(readAttribute);
    entities.set(name, { key: name, look: lookOf(name, props, settings), attributes });
  }

  function readRelations({ text, line }: Statement) {
    for (const { from, to, connector, label, props } of readConnections(text) ?? []) {
      const ends = { from: readEnd(from.name), to: readEnd(to.name) };
      if (!ends.from.entity || !ends.to.entity) {
        problems.push({ line, text: "A line needs a table on both sides" });
        return;
      }
      mention(ends.from);
      mention(ends.to);
      const id = `${String(relations.length)}:${from.name}>${to.name}`;
      relations.push({ id, ...ends, connector, label, color: colorNamed(props.color) });
    }
  }

  const relationsIn: Statement[] = [];
  for (const statement of statements) {
    const found = readLegend(statement, problems);
    legend = found ?? legend;
    if (found || readSetting(statement, "entities", settings, problems)) {
      continue;
    }
    if (!statement.body && readConnections(statement.text)) {
      relationsIn.push(statement);
      continue;
    }
    readEntity(statement);
  }
  // Last, so that a line can come before the tables it is between.
  relationsIn.forEach(readRelations);
  return { entities: [...entities.values()], relations, settings, legend, problems };
}
