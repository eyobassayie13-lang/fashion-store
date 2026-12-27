import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="bg-slate px-5 pb-20 pt-10 lg:px-10 lg:py-28">
      <h1 className="display display-xl max-w-2xl">We can&apos;t find that page</h1>
      <p className="mt-4 max-w-md text-lg">It may have moved, or the piece may no longer be available.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/new">Shop new in</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </div>
  );
}
