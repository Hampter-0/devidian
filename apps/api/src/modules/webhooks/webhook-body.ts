import type { WebhookKind } from "@devidian/shared";
import { messageOf, type WebhookMessage } from "./webhook-message.js";
import type { WebhookPayload } from "./webhook-payload.js";

const DISCORD_MAX = 2000;
const WITHOUT_PREVIEWS = 4;

function quoted(quote: string, escape: (text: string) => string) {
  if (!quote) {
    return "";
  }
  return `\n${quote
    .split("\n")
    .map((line) => `> ${escape(line)}`)
    .join("\n")}`;
}

// Also keeps someone's text from calling everyone in a channel.
const slackText = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function slackBody({ before, subject, after, quote }: WebhookMessage) {
  let about = "";
  if (subject) {
    about = ` ${slackText(subject.text)}`;
  }
  if (subject?.url) {
    about = ` <${subject.url}|${slackText(subject.text)}>`;
  }
  const text = `${slackText(before)}${about}${slackText(after)}${quoted(quote, slackText)}`;
  return { text, unfurl_links: false };
}

const discordText = (text: string) => text.replace(/[\\*_~`|<>[\]()#:@-]/g, "\\$&");

function discordBody({ before, subject, after, quote }: WebhookMessage) {
  let about = "";
  if (subject) {
    about = ` ${discordText(subject.text)}`;
  }
  if (subject?.url) {
    about = ` [${discordText(subject.text)}](${subject.url})`;
  }
  const sentence = `${discordText(before)}${about}${discordText(after)}`;
  return {
    content: `${sentence}${quoted(quote, discordText)}`.slice(0, DISCORD_MAX),
    allowed_mentions: { parse: [] },
    flags: WITHOUT_PREVIEWS,
  };
}

// Runs of plain text, as other blocks read markdown in what people wrote.
function richText(inlines: object[]) {
  return { type: "RichTextBlock", inlines };
}

function teamsBody({ before, subject, after, quote }: WebhookMessage) {
  const sentence: object[] = [{ type: "TextRun", text: before }];
  const actions: object[] = [];
  if (subject) {
    sentence.push({ type: "TextRun", text: ` ${subject.text}`, weight: "Bolder" });
  }
  if (subject?.url) {
    actions.push({ type: "Action.OpenUrl", title: "Open", url: subject.url });
  }
  sentence.push({ type: "TextRun", text: after });
  const body = [richText(sentence)];
  if (quote) {
    body.push(richText([{ type: "TextRun", text: quote, isSubtle: true }]));
  }
  const content = {
    $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
    type: "AdaptiveCard",
    version: "1.4",
    body,
    actions,
  };
  return {
    type: "message",
    attachments: [{ contentType: "application/vnd.microsoft.card.adaptive", content }],
  };
}

export function bodyFor(kind: WebhookKind, payload: WebhookPayload): object {
  switch (kind) {
    case "slack":
      return slackBody(messageOf(payload));
    case "discord":
      return discordBody(messageOf(payload));
    case "teams":
      return teamsBody(messageOf(payload));
    case "json":
      return payload;
  }
}
