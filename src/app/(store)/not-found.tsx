import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="eyebrow text-muted">404</p>
      <h1 className="display mt-3 text-4xl">We can&apos;t find that page</h1>
      <p className="mt-4 text-sm text-muted">It may have moved, or the piece may no longer be available.</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink href="/new">Shop new in</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </div>
  );
}
