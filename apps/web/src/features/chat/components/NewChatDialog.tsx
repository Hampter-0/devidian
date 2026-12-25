import { CHAT_PEOPLE_MAX, type Person } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Input } from "../../../components/ui/Input.js";
import { startChat } from "../chat.api.js";
import { refreshRooms } from "../rooms.js";

interface NewChatDialogProps {
  people: Person[];
  onStarted: (roomId: string) => void;
}

// Chooses one or more people to write to.
export function NewChatDialog({ people, onStarted }: NewChatDialogProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const shown = people.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    setQuery("");
    setChosen([]);
    setFailed(false);
  }

  function toggle(id: string) {
    if (chosen.includes(id)) {
      setChosen(chosen.filter((other) => other !== id));
      return;
    }
    setChosen([...chosen, id]);
  }

  async function start() {
    setBusy(true);
    try {
      const id = await startChat(chosen);
      await refreshRooms();
      handleOpenChange(false);
      onStarted(id);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="New message"
      description="Choose one or more people. Only you and they can see what is said."
      trigger={
        <Button variant="ghost" size="icon" aria-label="New message" className="size-6">
          <Plus />
        </Button>
      }
      footer={
        <Button disabled={chosen.length === 0 || busy} onClick={() => void start()}>
          Open chat
        </Button>
      }
    >
      <Input
        type="search"
        aria-label="Search people"
        placeholder="Search people"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
      />
      <ul aria-label="People" className="-mx-2 max-h-72 overflow-y-auto">
        {shown.map(({ id, name, image }) => (
          <li key={id}>
            <label className="flex h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-white/5">
              <input
                type="checkbox"
                className="size-4 cursor-pointer accent-obsidian-500"
                checked={chosen.includes(id)}
                disabled={!chosen.includes(id) && chosen.length >= CHAT_PEOPLE_MAX}
                onChange={() => {
                  toggle(id);
                }}
              />
              <span aria-hidden className="flex">
                <Avatar name={name} src={image} size="sm" />
              </span>
              <span className="truncate">{name}</span>
            </label>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="px-2 py-3 text-sm text-text-muted">Nobody to write to.</li>
        )}
      </ul>
      {failed && <Alert>Could not open the chat. Try again.</Alert>}
    </Dialog>
  );
}
