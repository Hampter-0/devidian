import type { FieldType } from "@devidian/shared";
import {
  CalendarDays,
  CircleChevronDown,
  Fingerprint,
  Hash,
  Link2,
  ListChecks,
  Search,
  Sigma,
  Timer,
  Type,
  Users,
  type LucideIcon,
} from "lucide-react";

interface FieldTypeInfo {
  label: string;
  icon: LucideIcon;
  // Examples of what people name a field of this type.
  placeholder: string;
  // Whether collaborators can be told when the value changes.
  notifies: boolean;
}

export const FIELD_TYPE_INFO: Record<FieldType, FieldTypeInfo> = {
  single_select: {
    label: "Single-select",
    icon: CircleChevronDown,
    placeholder: "Priority, stage, status…",
    notifies: true,
  },
  multi_select: {
    label: "Multi-select",
    icon: ListChecks,
    placeholder: "Platforms, teams, tags…",
    notifies: true,
  },
  date: {
    label: "Date",
    icon: CalendarDays,
    placeholder: "Publish date, estimated launch…",
    notifies: true,
  },
  people: {
    label: "People",
    icon: Users,
    placeholder: "Designer, owner, reviewer…",
    notifies: true,
  },
  reference: {
    label: "Reference",
    icon: Link2,
    placeholder: "Related work, supporting work…",
    notifies: false,
  },
  lookup: {
    label: "Lookup",
    icon: Search,
    placeholder: "Linked field, related field…",
    notifies: false,
  },
  text: { label: "Text", icon: Type, placeholder: "Notes, link, summary…", notifies: false },
  number: { label: "Number", icon: Hash, placeholder: "Hours, cost, amount…", notifies: false },
  formula: {
    label: "Formula",
    icon: Sigma,
    placeholder: "Budget, time spent, billable hours…",
    notifies: false,
  },
  id: {
    label: "ID",
    icon: Fingerprint,
    placeholder: "Marketing ID, Engineering ID, IT ID…",
    notifies: false,
  },
  timer: {
    label: "Timer",
    icon: Timer,
    placeholder: "Time tracked, minutes left…",
    notifies: false,
  },
};

export function FieldTypeIcon({ type, className }: { type: FieldType; className?: string }) {
  const Icon = FIELD_TYPE_INFO[type].icon;
  return <Icon aria-hidden className={className} />;
}
