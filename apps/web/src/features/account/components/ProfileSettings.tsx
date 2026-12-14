import type { SessionUser } from "@devidian/shared";
import { Card } from "../../../components/ui/Card.js";
import { AvatarForm } from "./AvatarForm.js";
import { ProfileDetailsForm } from "./ProfileDetailsForm.js";

export function ProfileSettings({ user }: { user: SessionUser }) {
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Profile</h2>
        <p className="text-sm text-text-muted">How others see you in this workspace.</p>
      </div>
      <Card className="space-y-6">
        <AvatarForm user={user} />
        <div className="border-t border-border" />
        <ProfileDetailsForm user={user} />
      </Card>
    </section>
  );
}
