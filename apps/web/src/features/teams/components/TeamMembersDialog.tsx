import type { Member, Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { CheckboxList } from "../../../components/ui/CheckboxList.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { setTeamMembers } from "../teams.api.js";

interface TeamMembersDialogProps {
  team: Team;
  members: Member[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TeamMembersDialog({ team, members, open, onOpenChange }: TeamMembersDialogProps) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const options = members.map((member) => ({
    value: member.id,
    label: member.name,
    description: member.email,
    icon: <Avatar name={member.name} src={member.image} size="sm" />,
  }));

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const userIds = new FormData(event.currentTarget).getAll("userIds").map(String);
    setPending(true);
    setFailed(false);
    try {
      await setTeamMembers(team.id, userIds);
      await router.invalidate();
      onOpenChange(false);
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Members of ${team.name}`}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <CheckboxList
          label="Members"
          name="userIds"
          options={options}
          defaultValues={team.memberIds}
        />
        {failed && <Alert>Could not save the members. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
