import { ArrowRight, CircleCheck, FileText } from "lucide-react";
import { FileIcon } from "../../../components/ui/files/FileIcon.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";
import { cn } from "../../../lib/cn.js";
import type { SearchItem } from "../search-items.js";

export function SearchItemIcon({ item }: { item: SearchItem }) {
  const { kind, label, color = "", done, icon } = item;
  if (kind === "project") {
    return <ProjectIcon project={{ name: label, color }} />;
  }
  if (kind === "file") {
    return <FileIcon name={label} className="size-5 rounded-md [&_svg]:size-3" />;
  }
  if (kind === "task") {
    return <CircleCheck className={cn("text-text-muted", done && "text-success")} />;
  }
  if (kind === "note") {
    return <FileText className="text-text-muted" />;
  }
  return icon ?? <ArrowRight className="text-text-muted" />;
}
