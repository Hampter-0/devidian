import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { RotateCw } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { isServerUnreachable } from "../server-error.js";

function messageFor(error: unknown) {
  if (isServerUnreachable(error)) {
    return {
      title: "Can't reach the server",
      description: "Devidian's API is not responding. Check that it is running, then try again.",
    };
  }
  return {
    title: "Something went wrong",
    description: "An unexpected error occurred. Try again, or reload the page.",
  };
}

export function ErrorPage({ error }: ErrorComponentProps) {
  const router = useRouter();
  const { title, description } = messageFor(error);

  return (
    <CenteredPage title={title} description={description}>
      <Button size="lg" className="w-full" onClick={() => void router.invalidate()}>
        <RotateCw />
        Try again
      </Button>
    </CenteredPage>
  );
}
