import { APP_NAME } from "@devidian/shared";

export function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <img src="/favicon.svg" alt="" width={72} height={72} />
      <h1 className="text-3xl font-semibold tracking-tight">{APP_NAME}</h1>
      <p className="max-w-sm text-text-muted">Plan, document and design together. Self-hosted.</p>
    </main>
  );
}
