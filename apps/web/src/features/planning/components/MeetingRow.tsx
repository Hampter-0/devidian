import { describeRepeat, type Meeting, type Occurrence } from "@devidian/shared";
import {
  CalendarX,
  MapPin,
  MoreHorizontal,
  MoveRight,
  Pencil,
  Repeat,
  Undo2,
  X,
} from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { placeOf } from "../meeting-times.js";

export interface MeetingActions {
  onEdit: (meeting: Meeting) => void;
  onMove: (meeting: Meeting, occurrence: Occurrence) => void;
  onSkip: (occurrence: Occurrence) => void;
  onRestore: (occurrence: Occurrence) => void;
  onCancel: (meeting: Meeting) => void;
}

interface MeetingRowProps {
  meeting: Meeting;
  occurrence: Occurrence;
  timezone: string;
  actions: MeetingActions;
}

const FACES = 5;

function Place({ location }: { location: string }) {
  let shown = <span className="truncate">{location}</span>;
  if (/^https?:\/\//.test(location)) {
    shown = (
      <a
        href={location}
        target="_blank"
        rel="noopener noreferrer"
        className="truncate text-obsidian-300 hover:underline"
      >
        {location.replace(/^https?:\/\//, "")}
      </a>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <MapPin aria-hidden className="size-3.5 shrink-0" />
      {shown}
    </span>
  );
}

function menuFor(props: MeetingRowProps): DropdownMenuItem[] {
  const { meeting, occurrence, actions } = props;
  const items: DropdownMenuItem[] = [
    {
      label: "Edit meeting",
      icon: <Pencil />,
      onSelect: () => {
        actions.onEdit(meeting);
      },
    },
  ];
  if (meeting.repeat) {
    items.push({
      label: "Move this one",
      icon: <MoveRight />,
      onSelect: () => {
        actions.onMove(meeting, occurrence);
      },
    });
  }
  if (occurrence.moved) {
    items.push({
      label: "Back to the usual time",
      icon: <Undo2 />,
      onSelect: () => {
        actions.onRestore(occurrence);
      },
    });
  }
  if (meeting.repeat) {
    items.push({
      label: "Skip this one",
      icon: <CalendarX />,
      onSelect: () => {
        actions.onSkip(occurrence);
      },
    });
  }
  items.push({
    label: "Call off meeting",
    icon: <X />,
    danger: true,
    separated: true,
    onSelect: () => {
      actions.onCancel(meeting);
    },
  });
  return items;
}

// One time a meeting is on.
export function MeetingRow(props: MeetingRowProps) {
  const { meeting, occurrence, timezone, actions } = props;
  const starts = placeOf(occurrence.startsAt, timezone);
  const ends = placeOf(occurrence.endsAt, timezone);
  const over = new Date(occurrence.endsAt) < new Date();
  const more = meeting.people.length - FACES;
  return (
    <li
      className={cn(
        "relative flex items-start gap-4 rounded-lg px-3 py-3 hover:bg-white/4",
        over && "opacity-55",
      )}
    >
      <span className="w-24 shrink-0 pt-0.5 text-sm tabular-nums">
        {starts.time} – {ends.time}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              actions.onEdit(meeting);
            }}
            className="cursor-pointer text-left text-sm font-medium hover:underline"
          >
            {meeting.title}
          </button>
          {occurrence.moved && <Badge>Moved</Badge>}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
          {meeting.repeat && (
            <span className="flex items-center gap-1.5">
              <Repeat aria-hidden className="size-3.5" />
              {describeRepeat(meeting.repeat)}
            </span>
          )}
          {meeting.location && <Place location={meeting.location} />}
        </div>
      </div>
      <span
        role="img"
        aria-label={`For ${meeting.people.map(({ name }) => name).join(", ")}`}
        className="hidden -space-x-1.5 pt-0.5 sm:flex"
      >
        {meeting.people.slice(0, FACES).map(({ id, name, image }) => (
          <Avatar key={id} name={name} src={image} size="sm" className="ring-2 ring-bg" />
        ))}
        {more > 0 && <span className="pl-3 text-xs text-text-muted">+{more}</span>}
      </span>
      <DropdownMenu
        align="end"
        items={menuFor(props)}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={`Actions for ${meeting.title} at ${starts.time}`}
          >
            <MoreHorizontal />
          </Button>
        }
      />
    </li>
  );
}
