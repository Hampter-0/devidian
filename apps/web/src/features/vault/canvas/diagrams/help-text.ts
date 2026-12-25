import type { CanvasDiagram } from "@devidian/shared";

interface HelpRow {
  code: string;
  text: string;
}

const LINES: HelpRow[] = [
  { code: "A > B", text: "Arrow. Also <, <>, - and with dashes -->, <--, <-->, --" },
  { code: "A > B, C", text: "One to several" },
  { code: "A > B > C", text: "One after another" },
  { code: "A > B: words [color: green]", text: "Words on the line and its colour" },
];
const LOOKS: HelpRow[] = [
  { code: "colorMode bold", text: "pastel, bold or outline" },
  { code: "styleMode plain", text: "shadow, plain or watercolor" },
  { code: "typeface rough", text: "clean, rough or mono" },
  { code: "textSize large", text: "small, medium or large" },
];
const ALWAYS: HelpRow[] = [
  { code: "title Name", text: "The title" },
  { code: "// words", text: "A comment" },
  { code: '"A > B"', text: "Quotes around a name with special characters" },
  {
    code: "legend [position: bottom] {\n  [color: red, label: Error]\n  [connection: -->, label: Later]\n}",
    text: "What colours, lines, icons and shapes stand for",
  },
];
const THING = "label, icon, color, link, and any of the looks below";

export const HELP: Record<CanvasDiagram, HelpRow[]> = {
  flow: [
    { code: "Name [shape: diamond, icon: user]", text: `Also ${THING}` },
    {
      code: "Group {\n  A, B\n}",
      text: "A group, which can have groups in it",
    },
    ...LINES,
    { code: "direction right", text: "down, up, right or left" },
    { code: "connectorStyle arc", text: "elbow, straight or arc, for the lines after it" },
    { code: "wrap off", text: "Words only break at \\n" },
    ...LOOKS,
    ...ALWAYS,
  ],
  architecture: [
    { code: "Api [icon: server, color: blue]", text: `An icon with its name. Also ${THING}` },
    { code: "Network {\n  Api, Database\n}", text: "A group, which can have groups in it" },
    ...LINES,
    { code: "direction down", text: "right, down, up or left" },
    { code: "connectorStyle arc", text: "elbow, straight or arc, for the lines after it" },
    ...LOOKS,
    ...ALWAYS,
  ],
  entities: [
    {
      code: "users [icon: user] {\n  id uuid pk\n  team_id uuid\n}",
      text: "A table with its rows",
    },
    { code: "users.team_id > teams.id", text: "Many to one" },
    { code: "teams.id < users.team_id", text: "One to many" },
    { code: "users - profiles", text: "One to one, and <> for many to many" },
    { code: "notation crows-foot", text: "chen (1 and N) or crows-foot" },
    ...LOOKS,
    ...ALWAYS,
  ],
  sequence: [
    { code: "Client > Server: Question", text: "A message. Also <, <>, - and with dashes" },
    { code: "Client [icon: user, color: blue]", text: "How a column looks" },
    {
      code: "alt [label: it worked] {\n  ...\n}\nelse {\n  ...\n}",
      text: "Also loop, opt, break, and par with and",
    },
    { code: "activate Server\ndeactivate Server", text: "Shows when someone is busy" },
    { code: "order Server, Client", text: "The order of the columns" },
    { code: "autoNumber on", text: "off, on or nested" },
    ...LOOKS,
    ...ALWAYS,
  ],
  process: [
    { code: "Shop {\n  Desk {\n    Order [type: event]\n  }\n}", text: "A pool with a lane in it" },
    { code: "Paid? [type: gateway]", text: `activity, event or gateway. Also ${THING}` },
    ...LINES,
    { code: "direction down", text: "right or down" },
    { code: "layout sequential", text: "compact, or every step in its own column" },
    ...LOOKS,
    ...ALWAYS,
  ],
};
