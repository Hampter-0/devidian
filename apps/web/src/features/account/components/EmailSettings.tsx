import { Alert } from "../../../components/ui/Alert.js";
import { Card } from "../../../components/ui/Card.js";
import { ChangeEmailForm } from "./ChangeEmailForm.js";

interface EmailSettingsProps {
  email: string;
  hasPassword: boolean;
  // Result of following a confirmation link, read from the URL.
  confirmation?: "done" | "failed";
}

function ConfirmationResult({
  email,
  confirmation,
}: Pick<EmailSettingsProps, "email" | "confirmation">) {
  if (confirmation === "done") {
    return <Alert tone="success">Your email is now {email}.</Alert>;
  }
  if (confirmation === "failed") {
    return <Alert>That confirmation link is invalid or expired. Ask for a new one below.</Alert>;
  }
  return null;
}

export function EmailSettings({ email, hasPassword, confirmation }: EmailSettingsProps) {
  let content = <ChangeEmailForm />;
  if (!hasPassword) {
    content = (
      <p className="text-sm text-text-muted">
        Set a password first, then you can change your email.
      </p>
    );
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Email</h2>
        <p className="text-sm text-text-muted">
          You sign in with <span className="text-text">{email}</span>. A new address needs
          confirming first.
        </p>
      </div>
      <Card className="space-y-4">
        <ConfirmationResult email={email} confirmation={confirmation} />
        {content}
      </Card>
    </section>
  );
}
