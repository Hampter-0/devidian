function sentence(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "* **scope:** add the inbox ([#52](…)) ([1c5aa85](…))" becomes "Add the inbox".
export function titlesInNotes(notes: string) {
  const titles: string[] = [];
  for (const line of notes.split("\n")) {
    const [, title] = /^\* (?:\*\*[^*]+\*\* )?(.+?)(?: \(\[.*)?\r?$/.exec(line) ?? [];
    if (title) {
      titles.push(sentence(title));
    }
  }
  return titles;
}

// "feat: add the inbox (#52)" becomes "Add the inbox". Changes that people don't notice have none.
export function titleOfCommit(message: string) {
  const [firstLine = ""] = message.split("\n");
  const [, title] =
    /^(?:feat|fix|perf)(?:\([^)]*\))?!?: (.+?)(?: \(#\d+\))?$/.exec(firstLine) ?? [];
  return title && sentence(title);
}
