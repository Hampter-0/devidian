import type { SessionUser } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { LogOut, Settings } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { signOut } from "../session.api.js";

interface UserMenuProps {
  user: SessionUser;
  collapsed: boolean;
}

export function UserMenu({ user, collapsed }: UserMenuProps) {
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    await router.navigate({ to: "/login" });
  }

  const header = (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium">{user.name}</p>
      <p className="truncate text-xs text-text-muted">{user.email}</p>
    </div>
  );

  return (
    <DropdownMenu
      side="top"
      header={header}
      items={[
        {
          label: "Settings",
          icon: <Settings />,
          onSelect: () => void router.navigate({ to: "/settings/account" }),
        },
        { label: "Sign out", icon: <LogOut />, onSelect: () => void handleSignOut() },
      ]}
      trigger={
        <button
          type="button"
          aria-label="Account menu"
          className={cn(
            "flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-panel-raised",
            collapsed && "justify-center",
          )}
        >
          <Avatar name={user.name} src={user.image} size="sm" />
          {!collapsed && <span className="truncate text-sm font-medium">{user.name}</span>}
        </button>
      }
    />
  );
}
