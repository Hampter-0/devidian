import { attachmentPath, fileType, type Attachment } from "@devidian/shared";
import { FileCaption } from "../../../components/ui/files/FileCaption.js";
import { FileIcon } from "../../../components/ui/files/FileIcon.js";
import { FileMenu } from "./FileMenu.js";
import { useTaskFiles } from "./use-task-files.js";

const MENU =
  "size-7 md:opacity-0 md:group-hover/file:opacity-100 md:focus-visible:opacity-100 md:data-[state=open]:opacity-100";

interface StoryFileProps {
  file: Attachment;
  // Off when what is around the file already has a menu for it.
  menu?: boolean;
}

// A file between the comments: images large, with their name under them.
export function StoryFile({ file, menu = true }: StoryFileProps) {
  const { open } = useTaskFiles();
  const { id, name } = file;
  function show() {
    open(file);
  }
  if (fileType(name).kind === "image") {
    return (
      <figure className="group/file mt-1.5 w-fit max-w-full">
        <button
          type="button"
          aria-label={`Open ${name}`}
          onClick={show}
          className="block max-w-full cursor-zoom-in"
        >
          <img
            src={attachmentPath(id)}
            alt=""
            className="max-h-90 max-w-full rounded-lg border border-border"
          />
        </button>
        <figcaption className="mt-1 flex h-7 items-center gap-2 text-xs text-text-muted">
          <span className="truncate">{name}</span>
          <span className="shrink-0">
            <FileCaption id={id} name={name} />
          </span>
          {menu && <FileMenu file={file} className={MENU} />}
        </figcaption>
      </figure>
    );
  }
  return (
    <div className="group/file relative mt-1.5 flex h-17 max-w-120 items-center gap-2.5 rounded-lg border border-border px-3 hover:border-text-muted/40">
      <FileIcon name={name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{name}</span>
        <FileCaption id={id} name={name} />
      </span>
      <button
        type="button"
        aria-label={`Open ${name}`}
        onClick={show}
        className="absolute inset-0 z-10 cursor-pointer rounded-lg"
      />
      {menu && <FileMenu file={file} className={`relative z-20 ${MENU}`} />}
    </div>
  );
}
