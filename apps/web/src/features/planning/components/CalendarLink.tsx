import type { CalendarFeed } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { CopyField } from "../../../components/ui/CopyField.js";
import { Switch } from "../../../components/ui/Switch.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { removeCalendarFeed, renewCalendarFeed, setFeedTasks } from "../planning.api.js";

const NONE: CalendarFeed = { url: null, tasks: false };

// A link to follow your meetings with in another calendar.
export function CalendarLink({ initial }: { initial: CalendarFeed }) {
  const [feed, setFeed] = useState(initial);

  async function change(action: () => Promise<CalendarFeed>) {
    try {
      setFeed(await action());
    } catch {
      showProblem("Something went wrong. Try again.");
    }
  }

  return (
    <section aria-label="Your calendar" className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Your calendar</h2>
        <p className="text-sm text-text-muted">
          Follow the meetings you are invited to in your own calendar app. Add this link there as a
          calendar to subscribe to; the app looks for changes by itself.
        </p>
      </div>
      <Card className="space-y-4">
        {!feed.url && (
          <Button variant="secondary" onClick={() => void change(renewCalendarFeed)}>
            Make a link
          </Button>
        )}
        {feed.url && (
          <>
            <CopyField label="Calendar link" value={feed.url} />
            <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
              Your tasks with a due date too
              <Switch
                checked={feed.tasks}
                onCheckedChange={(tasks) => void change(() => setFeedTasks(tasks))}
              />
            </label>
            <p className="text-sm text-text-muted">
              Whoever has this link can read your meetings, so keep it to yourself.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => void change(renewCalendarFeed)}>
                Make a new link
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void change(async () => {
                    await removeCalendarFeed();
                    return NONE;
                  })
                }
              >
                Turn off
              </Button>
            </div>
          </>
        )}
      </Card>
    </section>
  );
}
