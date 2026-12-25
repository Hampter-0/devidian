import { Button } from "../../../components/ui/Button.js";

interface ChangedNoticeProps {
  what?: "text" | "canvas";
  onShowTheirs: () => void;
  onKeepMine: () => void;
}

export function ChangedNotice({ what = "text", onShowTheirs, onKeepMine }: ChangedNoticeProps) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3.5 py-2 text-sm"
    >
      <span className="mr-auto">
        This note was changed somewhere else. Your {what} isn&apos;t saved.
      </span>
      <Button variant="secondary" size="sm" onClick={onShowTheirs}>
        Show the other {what}
      </Button>
      <Button variant="ghost" size="sm" onClick={onKeepMine}>
        Keep mine
      </Button>
    </div>
  );
}
