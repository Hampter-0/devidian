import { SEARCH_MAX } from "@devidian/shared";
import { Search } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Segments } from "../../../components/ui/Segments.js";
import { recentItems } from "../recent-items.js";
import { groupsFor, TABS, type SearchItem, type SearchTab, type Viewer } from "../search-items.js";
import { useSearchResults } from "../use-search-results.js";
import { rowId, SearchResultList } from "./SearchResultList.js";
import { SearchStatus } from "./SearchStatus.js";

const TAB_NAMES: Record<SearchTab, string> = {
  all: "All",
  projects: "Projects",
  tasks: "Tasks",
  notes: "Notes",
  files: "Files",
};
const TAB_OPTIONS = TABS.map((value) => ({ value, label: TAB_NAMES[value] }));

export interface SearchPanelProps {
  viewer: Viewer;
  // Off for guests, who only get the pages.
  canSearch: boolean;
  projects: Parameters<typeof groupsFor>[0]["projects"];
  pages: SearchItem[];
  actions: (query: string) => SearchItem[];
  onPick: (item: SearchItem, newTab: boolean) => void;
}

export function SearchPanel(props: SearchPanelProps) {
  const { viewer, canSearch, projects, pages, actions, onPick } = props;
  const listId = useId();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<SearchTab>("all");
  const [activeId, setActiveId] = useState<string>();
  const [recent] = useState(() => recentItems(viewer.userId));
  const { results, loading, failed } = useSearchResults(query, canSearch);
  const groups = groupsFor({
    query,
    tab,
    results,
    loading,
    projects,
    pages,
    actions,
    recent,
    viewer,
  });
  const items = groups.flatMap((group) => group.items);
  const active = items.find(({ id }) => id === activeId) ?? items[0];

  function showTab(next: SearchTab) {
    setTab(next);
    setActiveId(undefined);
  }

  function pick(item: SearchItem, newTab: boolean) {
    if ("tab" in item.target) {
      showTab(item.target.tab);
      return;
    }
    onPick(item, newTab);
  }

  function move(by: number) {
    const index = items.findIndex(({ id }) => id === active?.id);
    setActiveId(items[(index + by + items.length) % items.length]?.id);
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Enter can also be choosing a character, as in Japanese.
    if (event.nativeEvent.isComposing || items.length === 0) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move({ ArrowDown: 1, ArrowUp: -1 }[event.key]);
    }
    if (event.key === "Enter" && active) {
      event.preventDefault();
      pick(active, event.ctrlKey || event.metaKey);
    }
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-5">
        <Search className="size-4 shrink-0 text-text-muted" />
        <input
          autoFocus
          role="combobox"
          aria-label="Search"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={rowId(listId, active)}
          autoComplete="off"
          spellCheck={false}
          maxLength={SEARCH_MAX}
          placeholder="Search or go to…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveId(undefined);
          }}
          onKeyDown={handleKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-text-muted"
        />
      </div>
      {canSearch && (
        <div className="shrink-0 overflow-x-auto px-3 pt-3 [scrollbar-width:none]">
          <div className="w-fit">
            <Segments label="Search in" value={tab} options={TAB_OPTIONS} onChange={showTab} />
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <SearchStatus
          query={query}
          loading={loading}
          failed={failed}
          found={items.some(({ kind }) => kind !== "action")}
          empty={items.length === 0}
        />
        <SearchResultList
          id={listId}
          groups={groups}
          activeId={active?.id}
          query={query}
          onPoint={({ id }) => {
            setActiveId(id);
          }}
          onPick={(item, event) => {
            pick(item, event.ctrlKey || event.metaKey);
          }}
        />
      </div>
    </>
  );
}
