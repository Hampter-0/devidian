interface EmptyTimelineProps {
  // Whether there are tasks that the filter leaves out.
  filtered: boolean;
  // Whether there are tasks, but none of them has a date.
  undated?: boolean;
}

function messageFor({ filtered, undated = false }: EmptyTimelineProps) {
  const hint = "Give a task a date to see it here.";
  if (undated) {
    return { title: "Nothing planned", hint };
  }
  if (filtered) {
    return { title: "No tasks to show", hint: "None of the tasks fit the filter." };
  }
  return { title: "No tasks yet", hint };
}

export function EmptyTimeline(props: EmptyTimelineProps) {
  const { title, hint } = messageFor(props);
  return (
    <div className="px-6 pb-3 md:px-8 md:py-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-sm text-text-muted">{hint}</p>
    </div>
  );
}
