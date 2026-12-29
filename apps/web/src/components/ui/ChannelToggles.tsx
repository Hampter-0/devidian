import type { Channels } from "@devidian/shared";
import { BellRing, Inbox, Mail } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

interface ChannelTogglesProps {
  // What it is about, for screen readers.
  label: string;
  channels: Channels;
  // Off when the server can't send email.
  mail: boolean;
  onChange: (channels: Channels) => void;
}

interface ToggleProps {
  on: boolean;
  label: string;
  title: string;
  disabled?: boolean;
  icon: ReactNode;
  onClick: () => void;
}

function Toggle({ on, label, title, disabled, icon, onClick }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${title} for ${label}`}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-8 cursor-pointer items-center justify-center rounded-md border border-border text-text-muted transition-colors hover:text-text focus-visible:ring-3 focus-visible:ring-obsidian-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4",
        on && "border-obsidian-500 bg-obsidian-500/20 text-obsidian-300 hover:text-obsidian-300",
      )}
    >
      {icon}
    </button>
  );
}

// Whether something comes in the inbox, by email, as a push message, or not at all.
export function ChannelToggles({ label, channels, mail, onChange }: ChannelTogglesProps) {
  const { app, email, push } = channels;
  return (
    <span className="flex shrink-0 gap-1.5">
      <Toggle
        on={app}
        label={label}
        title="In the app"
        icon={<Inbox />}
        onClick={() => {
          onChange({ app: !app, email, push });
        }}
      />
      <Toggle
        on={email && mail}
        label={label}
        title="By email"
        disabled={!mail}
        icon={<Mail />}
        onClick={() => {
          onChange({ app, email: !email, push });
        }}
      />
      <Toggle
        on={push}
        label={label}
        title="Push on your devices"
        icon={<BellRing />}
        onClick={() => {
          onChange({ app, email, push: !push });
        }}
      />
    </span>
  );
}
