import { Card } from "../../../components/ui/Card.js";
import { ChangePasswordForm } from "./ChangePasswordForm.js";
import { SetPasswordForm } from "./SetPasswordForm.js";

export function PasswordSettings({ hasPassword }: { hasPassword: boolean }) {
  let form = <SetPasswordForm />;
  if (hasPassword) {
    form = <ChangePasswordForm />;
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Password</h2>
        <p className="text-sm text-text-muted">We email you whenever your password changes.</p>
      </div>
      <Card>{form}</Card>
    </section>
  );
}
