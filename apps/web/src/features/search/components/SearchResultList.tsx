import { searchWords } from "@devidian/shared";
import type { MouseEvent } from "react";
import type { SearchGroup, SearchItem } from "../search-items.js";
import { SearchRow } from "./SearchRow.js";

interface SearchResultListProps {
  id: string;
  groups: SearchGroup[];
  activeId: string | undefined;
  query: string;
  onPoint: (item: SearchItem) => void;
  onPick: (item: SearchItem, event: MouseEvent) => void;
}

export const rowId = (listId: string, item: SearchItem | undefined) =>
  item && `${listId}-${item.id}`;

export function SearchResultList(props: SearchResultListProps) {
  const { id, groups, activeId, query, onPoint, onPick } = props;
  const words = searchWords(query);
  return (
    <div role="listbox" id={id} aria-label="Results">
      {groups.map(({ title, items }) => (
        <div key={title} role="group" aria-label={title || undefined} className="pb-2">
          {title && (
            <p aria-hidden className="px-3 pt-2 pb-1 text-xs font-medium text-text-muted">
              {title}
            </p>
          )}
          {items.map((item) => (
            <SearchRow
              key={item.id}
              id={rowId(id, item) ?? ""}
              item={item}
              active={item.id === activeId}
              words={words}
              onPoint={() => {
                onPoint(item);
              }}
              onPick={(event) => {
                onPick(item, event);
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
