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
          className="group/heart grid size-11 place-items-center text-ink"
        >
          <span className="grid size-9 place-items-center rounded-full bg-surface transition-[scale] duration-200 group-hover/heart:scale-108">
            <HeartIcon width={17} height={17} filled={active} className={active ? "text-brand" : ""} />
          </span>
        </button>
      ) : (
        <button
          type="submit"
          aria-pressed={active}
          className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink text-lg font-semibold transition-colors hover:bg-ink hover:text-paper"
        >
          <HeartIcon width={18} height={18} filled={active} className={active ? "text-brand" : ""} />
          {active ? "Saved" : "Save"}
        </button>
      )}
    </form>
  );
}
