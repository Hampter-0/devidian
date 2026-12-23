// Files someone pastes. A spreadsheet or a document also brings a picture of what was copied;
// there the text is what they mean.
export function pastedFiles(data: DataTransfer | null) {
  const files = [...(data?.files ?? [])];
  const text = data?.getData("text/plain") ?? "";
  if (text !== "" && !files.some(({ name }) => name === text)) {
    return [];
  }
  return files;
}
