function isEmpty(value: unknown) {
  return (
    value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)
  );
}

// What isn't filled in only takes up room for whoever reads it.
export function leaveOutEmpty(values: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => !isEmpty(value)));
}
