import type { Meeting, Occurrence, Person, Planning, Team } from "@devidian/shared";
import { CalendarClock, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { useLiveChanges } from "../../../lib/live/use-live-changes.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { dueLabel } from "../../../lib/due-date.js";
import { addDays, parseIsoDate } from "../../../lib/iso-date.js";
import { agendaOf, placeOf } from "../meeting-times.js";
import {
  cancelMeeting,
  changeOccurrence,
  getPlanning,
  restoreOccurrence,
  saveMeeting,
} from "../planning.api.js";
import { CancelDialog } from "./CancelDialog.js";
import { MeetingDialog } from "./MeetingDialog.js";
import { MeetingRow, type MeetingActions } from "./MeetingRow.js";
import { MoveDialog } from "./MoveDialog.js";

export const FIRST_DAYS = 28;
const LONGEST = 364;

interface PlanningPageProps {
  projectKey: string;
  // From this day on, for the first weeks.
  from: string;
  initial: Planning;
  people: Person[];
  teams: Team[];
  // Of who looks.
  timezone: string;
}

type Open =
  | { kind: "edit"; meeting?: Meeting }
  | { kind: "move"; meeting: Meeting; occurrence: Occurrence }
  | { kind: "cancel"; meeting: Meeting };

function headingOf(day: string, today: string) {
  const long = parseIsoDate(day).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const short = dueLabel(day, today);
  if (short === "Today" || short === "Tomorrow") {
    return `${short}, ${long}`;
  }
  return long;
}

// The meetings of a project, day by day.
export function PlanningPage(props: PlanningPageProps) {
  const { projectKey, from, people, teams, timezone } = props;
  const [planning, setPlanning] = useState(props.initial);
  const [days, setDays] = useState(FIRST_DAYS);
  const [open, setOpen] = useState<Open>();
  const byId = new Map(planning.meetings.map((meeting) => [meeting.id, meeting]));
  const agenda = agendaOf(planning.occurrences, timezone);
  const today = placeOf(new Date().toISOString(), timezone).day;

  async function load(count: number) {
    setPlanning(await getPlanning(projectKey, from, addDays(from, count)));
    setDays(count);
  }

  async function thenLoad(action: () => Promise<void>) {
    await action();
    await load(days);
  }

  function attempt(action: () => Promise<void>) {
    action().catch(() => {
      showProblem("Something went wrong. Try again.");
    });
  }

  useLiveChanges(`project:${projectKey}`, () => {
    // Without a problem to show: it tries again at the next change.
    load(days).catch(() => undefined);
  });

  function close() {
    setOpen(undefined);
  }

  const actions: MeetingActions = {
    onEdit: (meeting) => {
      setOpen({ kind: "edit", meeting });
    },
    onMove: (meeting, occurrence) => {
      setOpen({ kind: "move", meeting, occurrence });
    },
    onSkip: ({ meetingId, day }) => {
      attempt(() =>
        thenLoad(() => changeOccurrence(projectKey, meetingId, day, { cancelled: true })),
      );
    },
    onRestore: ({ meetingId, day }) => {
      attempt(() => thenLoad(() => restoreOccurrence(projectKey, meetingId, day)));
    },
    onCancel: (meeting) => {
      setOpen({ kind: "cancel", meeting });
    },
  };

  return (
    <div className="mx-auto max-w-3xl px-6">
      <div className="flex items-center justify-between gap-4 pb-6">
        <p className="text-sm text-text-muted">
          Times are on your clock, {timezone.replaceAll("_", " ")}.
        </p>
        <Button
          size="sm"
          onClick={() => {
            setOpen({ kind: "edit" });
          }}
        >
          <Plus />
          New meeting
        </Button>
      </div>
      {agenda.length === 0 && (
        <EmptyState
          icon={<CalendarClock />}
          title="Nothing planned"
          description="Plan a standup, a review or anything else that comes back. Everyone who is invited gets it in their inbox and calendar."
        />
      )}
      <div className="space-y-6">
        {agenda.map(({ day, occurrences }) => (
          <section key={day} aria-label={headingOf(day, today)}>
            <h2 className="border-b border-border pb-2 text-sm font-semibold">
              {headingOf(day, today)}
            </h2>
            <ul className="pt-1">
              {occurrences.map((occurrence) => {
                const meeting = byId.get(occurrence.meetingId);
                if (!meeting) {
                  return null;
                }
                return (
                  <MeetingRow
                    key={`${occurrence.meetingId}-${occurrence.day}`}
                    meeting={meeting}
                    occurrence={occurrence}
                    timezone={timezone}
                    actions={actions}
                  />
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {planning.meetings.length > 0 && days < LONGEST && (
        <div className="py-6 text-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              attempt(() => load(Math.min(LONGEST, days + FIRST_DAYS)));
            }}
          >
            Show more weeks
          </Button>
        </div>
      )}
      {open?.kind === "edit" && (
        <MeetingDialog
          meeting={open.meeting}
          people={people}
          teams={teams}
          timezone={timezone}
          onClose={close}
          onSave={(input) => thenLoad(() => saveMeeting(projectKey, open.meeting?.id, input))}
        />
      )}
      {open?.kind === "move" && (
        <MoveDialog
          meeting={open.meeting}
          occurrence={open.occurrence}
          onClose={close}
          onSave={(to) =>
            thenLoad(() => changeOccurrence(projectKey, open.meeting.id, open.occurrence.day, to))
          }
        />
      )}
      {open?.kind === "cancel" && (
        <CancelDialog
          meeting={open.meeting}
          onClose={close}
          onCancel={() => thenLoad(() => cancelMeeting(projectKey, open.meeting.id))}
        />
      )}
    </div>
  );
}
