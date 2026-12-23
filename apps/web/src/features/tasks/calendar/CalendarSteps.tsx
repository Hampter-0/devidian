import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { monthLabel } from "./calendar-days.js";
import type { CalendarPlace, Zoom } from "./use-calendar-place.js";

interface CalendarStepsProps {
  place: CalendarPlace;
  zoom: Zoom;
  today: string;
}

// Goes a month or week back or on, or to today.
export function CalendarSteps({ place, zoom, today }: CalendarStepsProps) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={`Previous ${zoom}`}
        onClick={() => {
          place.move(-1);
        }}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          place.goTo(today);
        }}
      >
        Today
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        aria-label={`Next ${zoom}`}
        onClick={() => {
          place.move(1);
        }}
      >
        <ChevronRight />
      </Button>
      <h2 aria-live="polite" className="ml-1 text-sm font-medium whitespace-nowrap">
        {monthLabel(place.named)}
      </h2>
    </div>
  );
}
