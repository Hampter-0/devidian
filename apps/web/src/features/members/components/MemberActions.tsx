import { canManageMember, type Member, type SessionUser } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Ellipsis, ShieldCheck, ShieldOff, UserMinus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { changeRole } from "../members.api.js";
import { RemoveMemberDialog } from "./RemoveMemberDialog.js";

interface MemberActionsProps {
  actor: SessionUser;
  member: Member;
  onError: (message: string) => void;
}

export function MemberActions({ actor, member, onError }: MemberActionsProps) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  if (!canManageMember(actor, member)) {
    return null;
  }

  async function setRole(role: "admin" | "member") {
    try {
      await changeRole(member.id, role);
      await router.invalidate();
    } catch {
      onError(`Could not change ${member.name}'s role. Try again.`);
    }
  }

  const items: DropdownMenuItem[] = [];
  if (member.role === "member" && canManageMember(actor, member, "admin")) {
    items.push({
      label: "Make admin",
      icon: <ShieldCheck />,
      onSelect: () => void setRole("admin"),
    });
  }
  if (member.role === "admin") {
    items.push({
      label: "Make member",
      icon: <ShieldOff />,
      onSelect: () => void setRole("member"),
    });
  }
  items.push({
    label: "Remove from workspace",
    icon: <UserMinus />,
    danger: true,
    onSelect: () => {
      setRemoving(true);
    },
  });

  return (
    <>
      <DropdownMenu
        align="end"
        items={items}
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${member.name}`}>
            <Ellipsis />
          </Button>
        }
      />
      <RemoveMemberDialog member={member} open={removing} onOpenChange={setRemoving} />
    </>
  );
}
