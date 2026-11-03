import { toggleWishlist } from "@/app/(store)/actions/wishlist";
import { HeartIcon } from "@/components/ui/icons";

/** Plain form: works without JavaScript; signed-out shoppers are sent to sign in. */
export function WishlistButton({
  productId,
  active,
  back,
  name,
  variant = "icon",
}: {
  productId: string;
  active: boolean;
  back: string;
  name: string;
  variant?: "icon" | "full";
}) {
  return (
    <form action={toggleWishlist}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="back" value={back} />
      {variant === "icon" ? (
        <button
          type="submit"
          aria-pressed={active}
          aria-label={active ? `Remove ${name} from saved items` : `Save ${name}`}
          className="grid size-9 place-items-center rounded-full bg-paper/90 text-ink transition hover:bg-paper"
        >
          <HeartIcon width={18} height={18} filled={active} className={active ? "text-accent" : ""} />
        </button>
      ) : (
        <button
          type="submit"
          aria-pressed={active}
          className="inline-flex h-13 w-full items-center justify-center gap-2 border border-ink text-xs font-medium uppercase tracking-wide hover:bg-stone"
        >
          <HeartIcon width={18} height={18} filled={active} className={active ? "text-accent" : ""} />
          {active ? "Saved" : "Save"}
        </button>
      )}
    </form>
  );
}
