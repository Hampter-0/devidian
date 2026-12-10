import type { ReactNode } from "react";
import { Card } from "./Card.js";
import { WorkspaceLogo } from "./WorkspaceLogo.js";

interface CenteredPageProps {
  title: string;
  description?: ReactNode;
  logoUrl?: string | null;
  children: ReactNode;
}

export function CenteredPage({ title, description, logoUrl, children }: CenteredPageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <WorkspaceLogo logoUrl={logoUrl} size={44} />
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="text-sm text-text-muted">{description}</p>}
          </div>
        </div>
        <Card className="p-6">{children}</Card>
      </div>
    </main>
  );
}
