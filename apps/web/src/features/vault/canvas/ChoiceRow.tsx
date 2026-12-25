interface ChoiceRowProps<T extends string> {
  label: string;
  names: Record<T, string>;
  value: T;
  onPick: (value: T) => void;
}

// A few choices as wide as the panel they are in.
export function ChoiceRow<T extends string>({ label, names, value, onPick }: ChoiceRowProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md bg-bg p-0.5 text-xs">
      {(Object.keys(names) as T[]).map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={choice === value}
          className="flex-1 cursor-pointer rounded px-2 py-1.5 text-text-muted hover:text-text aria-pressed:bg-panel-raised aria-pressed:text-text"
          onClick={() => {
            onPick(choice);
          }}
        >
          {names[choice]}
        </button>
      ))}
    </div>
  );
}
