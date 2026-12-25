import type { Attachment } from "@devidian/shared";
import { FileCard } from "../../../components/ui/files/FileCard.js";
import { FileMenu } from "./FileMenu.js";
import { useTaskFiles } from "./use-task-files.js";

const MENU =
  "relative z-20 size-7 md:opacity-0 md:group-hover/file:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100";

interface StoryFileProps {
  file: Attachment;
  // Off when what is around the file already has a menu for it.
  menu?: boolean;
}

// A file between the comments.
export function StoryFile({ file, menu = true }: StoryFileProps) {
  const { open } = useTaskFiles();
  return (
    <FileCard
      file={file}
      onOpen={() => {
        open(file);
      }}
      menu={menu && <FileMenu file={file} className={MENU} />}
    />
  );
}
