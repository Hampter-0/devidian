import { attachmentPath, fileType, type Attachment } from "@devidian/shared";
import { FileCaption } from "../../../components/ui/files/FileCaption.js";
import { FileIcon } from "../../../components/ui/files/FileIcon.js";
import { FileMenu } from "./FileMenu.js";
import { useTaskFiles } from "./use-task-files.js";

const MENU =
  "absolute top-1 right-1 z-20 size-7 md:opacity-0 md:group-hover/file:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100";

// A file among the task's attachments: an image as itself, anything else as a card.
export function FileTile({ file }: { file: Attachment }) {
  const { open } = useTaskFiles();
  const { id, name } = file;
  const button = (
    <button
      type="button"
      aria-label={`Open ${name}`}
      title={name}
      className="absolute inset-0 z-10 cursor-pointer rounded-lg"
      onClick={() => {
        open(file);
      }}
    />
  );
  if (fileType(name).kind === "image") {
    return (
      <li className="group/file relative h-17 max-w-full min-w-17 overflow-hidden rounded-lg border border-border bg-panel-raised">
        <img src={attachmentPath(id)} alt="" className="mx-auto h-full max-w-59 object-cover" />
        {button}
        <FileMenu file={file} className={MENU} />
      </li>
    );
  }
  return (
    <li className="group/file relative flex h-17 w-59 max-w-full items-center gap-2.5 rounded-lg border border-border px-3 hover:border-text-muted/40">
      <FileIcon name={name} />
      <span className="min-w-0">
        <span className="block truncate text-sm">{name}</span>
        <FileCaption id={id} name={name} />
      </span>
      {button}
      <FileMenu file={file} className={MENU} />
    </li>
  );
}
