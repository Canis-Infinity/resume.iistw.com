'use client';
import { Button } from '@/components/ui/button';
export default function ErrorPage({ reset }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-28">
      <h1 className="mb-4 text-2xl font-semibold">履歷暫時無法載入</h1>
      <p className="mb-6 text-muted-foreground">Please try again shortly.</p>
      <Button onClick={reset}>重新載入 / Retry</Button>
    </main>
  );
}
