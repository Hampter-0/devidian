import { fileType, type FileKind } from "@devidian/shared";
import {
  File,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../../lib/cn.js";

const LOOKS: Record<FileKind, [LucideIcon, string]> = {
  image: [FileImage, "bg-success"],
  pdf: [FileText, "bg-danger"],
  video: [FileVideo, "bg-obsidian-500"],
  audio: [FileAudio, "bg-warning"],
  text: [FileText, "bg-sky-500"],
  markdown: [FileText, "bg-sky-500"],
  sheet: [FileSpreadsheet, "bg-emerald-600"],
  other: [File, "bg-text-muted/60"],
};

export function FileIcon({ name, className }: { name: string; className?: string }) {
  const [Icon, color] = LOOKS[fileType(name).kind];
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-[9px] text-white",
        color,
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}
