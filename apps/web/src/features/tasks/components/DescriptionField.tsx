import type { Person } from "@devidian/shared";
import { FormatBar } from "../../../components/ui/rich-text/FormatBar.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { useFocusInside } from "../../../components/ui/rich-text/use-focus-inside.js";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useTaskFiles } from "../files/use-task-files.js";
import { useTaskUploads } from "../files/use-task-uploads.js";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";

interface DescriptionFieldProps {
  description: string;
  people: Person[];
  onSave: (description: string) => void;
}

// Reads as plain text under its heading; while you write, the format bar takes the heading's place.
export function DescriptionField({ description, people, onSave }: DescriptionFieldProps) {
  const files = useTaskFiles();
  const images = useTaskUploads(files.taskId, "inline");
  const state = useRichText({
    label: "Description",
    placeholder: "What is this task about?",
    initial: description,
    people,
    files: {
      onImages: (picked, place) => {
        images.add(picked, (image) => {
          const text = place(image);
          // Saved at once, as the image is there already and the focus may be elsewhere.
          if (text !== undefined) {
            onSave(text);
          }
        });
      },
      onFiles: files.add,
      onOpenFile: files.open,
    },
  });
  const { inside, handlers } = useFocusInside(() => {
    if (state.text !== description) {
      onSave(state.text);
    }
  });
  return (
    <div
      {...handlers}
      data-takes-files
      data-writing={inside || undefined}
      className="-mx-2.5 rounded-lg border border-transparent focus-within:border-text-muted/60 hover:border-border focus-within:hover:border-text-muted/60"
    >
      <div className="flex min-h-9 items-center px-1">
        {inside && <FormatBar state={state} long />}
        {!inside && <h3 className="px-1.25 text-sm font-medium">Description</h3>}
      </div>
      <RichTextField
        state={state}
        people={people}
        className="[&_.rich-text]:min-h-40 [&_.rich-text]:px-2.25 [&_.rich-text]:pt-1 [&_.rich-text]:pb-2"
      />
      {images.uploads.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-2 pb-2">
          <UploadCards uploads={images.uploads} />
        </ul>
      )}
    </div>
  );
}
