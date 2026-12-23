interface PickOptions {
  imagesOnly?: boolean;
  multiple?: boolean;
}

// Opens the browser's own window to choose files from.
export function pickFiles(
  onPick: (files: File[]) => void,
  { imagesOnly = false, multiple = true }: PickOptions = {},
) {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = multiple;
  input.hidden = true;
  if (imagesOnly) {
    input.accept = "image/*";
  }
  input.addEventListener("change", () => {
    const files = [...(input.files ?? [])];
    input.remove();
    if (files.length > 0) {
      onPick(files);
    }
  });
  input.addEventListener("cancel", () => {
    input.remove();
  });
  document.body.append(input);
  input.click();
}
