import { APP_NAME } from "@devidian/shared";
import { Menu } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";

export function MobileTopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
      <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={onOpenMenu}>
        <Menu />
      </Button>
      <img src="/favicon.svg" alt="" width={20} height={20} />
      <span className="font-semibold">{APP_NAME}</span>
    </div>
  );
}
