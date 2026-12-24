import type { SearchResults } from "@devidian/shared";
import { useEffect, useState } from "react";
import { searchAll } from "./search.api.js";

const TYPING_PAUSE = 150;

interface Found {
  query: string;
  // Undefined when the search failed.
  results?: SearchResults;
}

// What the server finds. While it looks, what was found for the words before stays.
export function useSearchResults(text: string, enabled: boolean) {
  const query = text.trim();
  const wanted = enabled && query !== "";
  const [found, setFound] = useState<Found>();

  useEffect(() => {
    if (!wanted) {
      return;
    }
    let current = true;
    const show = (next: Found) => {
      if (current) {
        setFound(next);
      }
    };
    const timer = setTimeout(() => {
      searchAll(query).then(
        (results) => {
          show({ query, results });
        },
        () => {
          show({ query });
        },
      );
    }, TYPING_PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, wanted]);

  if (!wanted) {
    return { results: undefined, loading: false, failed: false };
  }
  const loading = found?.query !== query;
  return { results: found?.results, loading, failed: !loading && !found.results };
}
