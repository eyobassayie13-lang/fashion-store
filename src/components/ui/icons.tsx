import { Heart, type LucideProps } from "lucide-react";

/** One icon set (Lucide) for the whole shop. */
export {
  Search as SearchIcon,
  User as UserIcon,
  ShoppingBag as BagIcon,
  Menu as MenuIcon,
  X as CloseIcon,
  ChevronLeft as PrevIcon,
  ChevronRight as NextIcon,
  ArrowRight as ArrowIcon,
  Truck as TruckIcon,
  ArrowLeftRight as ExchangeIcon,
  Banknote as CashIcon,
  Ruler as RulerIcon,
  SlidersHorizontal as FilterIcon,
  Plus as PlusIcon,
  Minus as MinusIcon,
  Info as InfoIcon,
  Shuffle as ShuffleIcon,
} from "lucide-react";

export function HeartIcon({ filled, ...props }: LucideProps & { filled?: boolean }) {
  return <Heart {...props} fill={filled ? "currentColor" : "none"} />;
}
