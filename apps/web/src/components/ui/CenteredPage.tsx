import type { ReactNode } from "react";
import { Card } from "./Card.js";

interface CenteredPageProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

export function CenteredPage({ title, description, children }: CenteredPageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <img src="/favicon.svg" alt="Devidian" width={44} height={44} />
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
