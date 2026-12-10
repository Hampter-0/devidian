import { useMatches } from "@tanstack/react-router";
import { useEffect } from "react";

// Uses the deepest route's staticData.title, e.g. "Inbox - Company".
export function useDocumentTitle(siteName: string) {
  const matches = useMatches();
  const pageTitle = matches.findLast((match) => match.staticData.title)?.staticData.title;

  useEffect(() => {
    if (pageTitle) {
      document.title = `${pageTitle} - ${siteName}`;
      return;
    }
    document.title = siteName;
  }, [pageTitle, siteName]);
}
