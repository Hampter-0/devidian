interface SearchStatusProps {
  query: string;
  loading: boolean;
  failed: boolean;
  // Whether anything was found, besides things to do.
  found: boolean;
  empty: boolean;
}

function messageFor({ query, loading, failed, found, empty }: SearchStatusProps) {
  if (failed) {
    return "Could not search. Try again.";
  }
  if (query.trim() === "") {
    return empty && "Type to search";
  }
  if (found) {
    return undefined;
  }
  if (loading) {
    return "Searching…";
  }
  return `Nothing found for “${query.trim()}”`;
}

export function SearchStatus(props: SearchStatusProps) {
  const message = messageFor(props);
  return (
    <p role="status" className="px-3 py-4 text-center text-sm text-text-muted empty:hidden">
      {message}
    </p>
  );
}
