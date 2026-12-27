/**
 * Demonstration catalogue: fictional concept products for presentations.
 *
 * - Every product is flagged isSample, so it is only visible or purchasable while DEMO_MODE=true.
 * - Names follow one system: each piece is named after an Ethiopian landscape (lakes, mountains,
 *   rivers, forests). No real brand names are used and nothing implies designer or authentic goods.
 * - Photographs are free Unsplash and Burst images used as illustration (see public/demo/asset-manifest.json).
 *   The garments pictured are not for sale; colours and copy describe what the photo shows.
 * - Prices are illustrative ETB amounts. Measurements are sample values for demonstrating the size guide.
 */

export type DemoProduct = {
  slug: string;
  name: string;
  gender: "WOMEN" | "MEN" | "UNISEX";
  category: string;
  price: number;
  /** The first colour is the one photographed. */
  colours: { name: string; hex: string }[];
  sizes: string[];
  material: string;
  care: string;
  fit: string;
  description: string;
  source: "OWN_LABEL" | "PARTNER";
  supplier?: "leather" | "knit" | "imports";
  cost?: number;
  flags?: { new?: boolean; featured?: boolean; statement?: boolean };
  measure?: Partial<Record<"chestCm" | "waistCm" | "hipCm" | "shoulderCm" | "lengthCm" | "sleeveCm" | "inseamCm", number>>;
  collections: string[];
  /** Alt text for the two images: the main photograph and a second view (same shoot or detail crop). */
  alt: [string, string];
};

const C = {
  camel: { name: "Camel", hex: "#b8875a" },
  apricot: { name: "Apricot", hex: "#d9a487" },
  ivory: { name: "Ivory", hex: "#f1ebdf" },
  ecru: { name: "Ecru", hex: "#e6dcc8" },
  oatmeal: { name: "Oatmeal", hex: "#d8ccb6" },
  navy: { name: "Midnight", hex: "#1f2a44" },
  black: { name: "Black", hex: "#161514" },
  taupe: { name: "Taupe", hex: "#a8917f" },
  rosewood: { name: "Rosewood", hex: "#b88c7b" },
  champagne: { name: "Champagne", hex: "#d8c7a8" },
  burgundy: { name: "Burgundy", hex: "#6b2430" },
  charcoal: { name: "Charcoal", hex: "#3a3a3c" },
  stone: { name: "Stone", hex: "#c9c0b1" },
  cognac: { name: "Cognac", hex: "#9a5a2c" },
  espresso: { name: "Espresso", hex: "#3d2a22" },
  sage: { name: "Sage", hex: "#8fae9e" },
  white: { name: "White", hex: "#f7f6f2" },
  silver: { name: "Silver", hex: "#c4c6c8" },
  heather: { name: "Heather grey", hex: "#cfd1d4" },
  indigo: { name: "Indigo", hex: "#2f4468" },
  washed: { name: "Washed blue", hex: "#a9c0d1" },
  sky: { name: "Sky", hex: "#bcd3e6" },
  brick: { name: "Brick", hex: "#a24450" },
  oxblood: { name: "Oxblood", hex: "#5c2a24" },
} as const;

const DRY = "Dry clean only.";
const WOOL = "Dry clean. Brush after wear and rest between wears. Store on a shaped hanger.";
const KNIT = "Hand wash cold with wool detergent. Dry flat in shade. Do not wring or hang.";
const LINEN = "Machine wash cold, gentle cycle. Line dry in shade. Iron while slightly damp.";
const SATIN = "Hand wash cold or dry clean. Cool iron on the reverse.";
const LEATHER = "Wipe with a soft dry cloth. Condition twice a year. Store stuffed, in its dust bag, away from sunlight.";
const COTTON = "Machine wash cold, inside out, with similar colours. Line dry. Do not iron prints or trims.";
const DENIM = "Machine wash cold, inside out, and not too often. Line dry. The colour softens with wear.";
const JEAN = ["28", "30", "32", "34", "36"];
const W = ["XS", "S", "M", "L"];
const M = ["S", "M", "L", "XL"];

export const DEMO_PRODUCTS: DemoProduct[] = [
  // ── Off duty: casual pieces, newest first ───────────────────────────────
  {
    slug: "legehar-heavyweight-hoodie", name: "Legehar Heavyweight Hoodie", gender: "MEN", category: "hoodies", price: 5200,
    colours: [C.heather, C.black], sizes: M, material: "80% cotton, 20% polyester; 450 g brushed fleece", care: COTTON,
    fit: "Boxy, with a dropped shoulder. Shown in heather grey.",
    description: "A thick, brushed-back hoodie with a double-layer hood, a kangaroo pocket and firm ribbing that keeps its shape. No drawcord and no logo.",
    source: "OWN_LABEL", cost: 2100, flags: { new: true, featured: true }, measure: { chestCm: 122, lengthCm: 69, sleeveCm: 60 },
    collections: ["off-duty"], alt: ["Model in a heather grey heavyweight hoodie sitting on a stool", "Close view of the grey hoodie and its double-layer hood"],
  },
  {
    slug: "semera-cropped-tee", name: "Semera Cropped Tee", gender: "WOMEN", category: "t-shirts", price: 1900,
    colours: [C.white, C.black], sizes: W, material: "100% combed cotton, 220 g", care: COTTON,
    fit: "Boxy and cropped at the waist. Shown in white.",
    description: "A solid cotton tee with a neat neckband, wide sleeves and a cropped hem that meets a high waistband.",
    source: "OWN_LABEL", cost: 700, flags: { new: true, featured: true }, measure: { chestCm: 100, shoulderCm: 46, lengthCm: 50 },
    collections: ["off-duty"], alt: ["Model in a white cropped tee and light denim shorts", "Close view of the white tee and its neckband"],
  },
  {
    slug: "sululta-heavyweight-hoodie", name: "Sululta Snap-Neck Hoodie", gender: "MEN", category: "hoodies", price: 5600,
    colours: [C.taupe], sizes: M, material: "80% cotton, 20% polyester; 450 g brushed fleece", care: COTTON,
    fit: "Relaxed, with a dropped shoulder. Shown in taupe.",
    description: "The same dense fleece as our heavyweight hoodie, with a snap at the neck so the hood stands up or folds flat.",
    source: "OWN_LABEL", cost: 2300, flags: { new: true, featured: true }, measure: { chestCm: 124, lengthCm: 70, sleeveCm: 60 },
    collections: ["off-duty"], alt: ["Model in a taupe snap-neck hoodie looking at the camera", "Close view of the taupe hoodie and its snap neck"],
  },
  {
    slug: "shala-denim-shorts", name: "Shala Denim Shorts", gender: "WOMEN", category: "shorts", price: 3200,
    colours: [C.washed], sizes: W, material: "100% cotton denim", care: DENIM,
    fit: "High rise with a turned hem. Shown in washed blue.",
    description: "Rigid denim shorts with a high waist, five pockets and a loosely turned hem. They soften with every wear.",
    source: "OWN_LABEL", cost: 1300, flags: { new: true }, measure: { waistCm: 66, hipCm: 96, lengthCm: 32 },
    collections: ["off-duty"], alt: ["Model in washed blue denim shorts and a white tee", "Close view of the washed denim shorts and pockets"],
  },
  {
    slug: "akaki-straight-jean", name: "Akaki Straight Jean", gender: "MEN", category: "jeans", price: 5600,
    colours: [C.indigo], sizes: JEAN, material: "99% cotton, 1% elastane; 13 oz denim", care: DENIM,
    fit: "Mid rise, straight leg. Shown in indigo.",
    description: "A straight-leg jean in deep indigo with light fading through the thigh. Long enough to turn up at the hem.",
    source: "OWN_LABEL", cost: 2300, flags: { new: true, featured: true }, measure: { waistCm: 76, hipCm: 98, inseamCm: 81, lengthCm: 106 },
    collections: ["off-duty"], alt: ["Model in indigo straight jeans leaning on a wooden wall", "Close view of the faded indigo denim"],
  },
  {
    slug: "kolfe-leather-jacket", name: "Kolfe Leather Jacket", gender: "WOMEN", category: "jackets", price: 21500,
    colours: [C.black], sizes: W, material: "100% sheepskin leather; viscose lining", care: LEATHER,
    fit: "Oversized, hip length. Shown in black.",
    description: "A long, roomy leather jacket with a clean collar and wide sleeves. Wear it over a tee by day and a slip dress at night.",
    source: "PARTNER", supplier: "leather", flags: { new: true, statement: true }, measure: { chestCm: 112, shoulderCm: 46, lengthCm: 78, sleeveCm: 60 },
    collections: ["off-duty"], alt: ["Model in an oversized black leather jacket and cream trousers", "Close view of the black leather sleeve and collar"],
  },
  {
    slug: "jemo-knit-runner", name: "Jemo Knit Runner", gender: "UNISEX", category: "shoes", price: 6800,
    colours: [C.black], sizes: ["37", "38", "39", "40", "41", "42", "43", "44"], material: "Textured knit upper; foam and rubber sole", care: "Brush off dirt, then wipe with a damp cloth. Air dry away from direct sun.",
    fit: "True to size. Shown in black.",
    description: "A light, sock-like trainer in textured black knit on a white foam sole, with speckled laces.",
    source: "PARTNER", supplier: "imports", flags: { new: true, featured: true },
    collections: ["off-duty"], alt: ["Black knit running shoe with a white sole, side view", "Close view of the textured knit and speckled laces"],
  },
  {
    slug: "arba-straight-jean", name: "Arba Straight Jean", gender: "WOMEN", category: "jeans", price: 5400,
    colours: [C.washed, C.indigo], sizes: JEAN, material: "100% cotton denim", care: DENIM,
    fit: "High rise, straight leg. Shown in washed blue.",
    description: "A rigid, high-waisted jean in a pale vintage wash with a straight leg that falls clean over shoes.",
    source: "OWN_LABEL", cost: 2200, flags: { new: true }, measure: { waistCm: 66, hipCm: 94, inseamCm: 78, lengthCm: 104 },
    collections: ["off-duty"], alt: ["Back view of a model in washed blue straight jeans", "Close view of the back pockets on the washed jeans"],
  },
  {
    slug: "mojo-leather-jacket", name: "Mojo Leather Jacket", gender: "MEN", category: "jackets", price: 22500,
    colours: [C.oxblood], sizes: M, material: "100% lambskin leather; quilted lining", care: LEATHER,
    fit: "Regular fit; ends at the waist. Shown in oxblood.",
    description: "A waxed leather jacket with a stand collar, chest pockets and tab cuffs, in a brown that shows its age well.",
    source: "PARTNER", supplier: "leather", flags: { new: true, statement: true }, measure: { chestCm: 110, shoulderCm: 47, lengthCm: 66, sleeveCm: 65 },
    collections: ["off-duty"], alt: ["Model in an oxblood leather jacket over a white tee", "Close view of the leather chest pocket and collar"],
  },
  {
    slug: "adaba-ribbed-midi-skirt", name: "Adaba Ribbed Midi Skirt", gender: "WOMEN", category: "skirts", price: 5400,
    colours: [C.brick], sizes: W, material: "70% viscose, 30% cotton", care: KNIT,
    fit: "High waist, A-line, mid-calf. Shown in brick.",
    description: "A textured midi skirt with fine vertical ribs and a soft ruffle along the hem. It moves when you walk.",
    source: "PARTNER", supplier: "knit", flags: { new: true, featured: true }, measure: { waistCm: 66, hipCm: 100, lengthCm: 82 },
    collections: ["highland-edit"], alt: ["Model in a brick ribbed midi skirt and a white tee", "Close view of the ribbed texture and ruffled hem"],
  },
  {
    slug: "guna-mock-neck-knit", name: "Guna Mock-Neck Knit", gender: "WOMEN", category: "knitwear", price: 6900,
    colours: [C.ivory], sizes: W, material: "60% cotton, 40% wool", care: KNIT,
    fit: "Slightly cropped with full sleeves. Shown in ivory.",
    description: "A ribbed, boxy knit with a mock neck and full sleeves gathered into long cuffs.",
    source: "PARTNER", supplier: "knit", flags: { new: true, featured: true }, measure: { chestCm: 108, lengthCm: 56, sleeveCm: 58 },
    collections: ["highland-edit"], alt: ["Model in an ivory mock-neck knit", "Close view of the ivory ribbed knit"],
  },
  {
    slug: "burayu-slim-jean", name: "Burayu Slim Jean", gender: "MEN", category: "jeans", price: 5900,
    colours: [C.navy], sizes: JEAN, material: "98% cotton, 2% elastane; 11 oz denim", care: DENIM,
    fit: "Mid rise, slim to the ankle. Shown in midnight.",
    description: "A dark, clean jean with no fading, slim enough for a coat and trainers and comfortable enough for all day.",
    source: "OWN_LABEL", cost: 2400, flags: { new: true }, measure: { waistCm: 76, hipCm: 96, inseamCm: 79, lengthCm: 103 },
    collections: ["off-duty"], alt: ["Model in midnight slim jeans and a black roll-neck", "Close view of the slim midnight jeans"],
  },
  {
    slug: "chamo-striped-wide-leg-trouser", name: "Chamo Striped Wide-Leg Trouser", gender: "WOMEN", category: "trousers", price: 6200,
    colours: [C.navy], sizes: ["S", "M", "L", "XL", "2XL"], material: "100% viscose", care: LINEN,
    fit: "High elasticated waist, very wide leg. Shown in midnight stripe.",
    description: "Fluid striped trousers with an easy waistband and a leg wide enough to swing. Made for heat.",
    source: "OWN_LABEL", cost: 2500, flags: { new: true }, measure: { waistCm: 74, hipCm: 108, inseamCm: 78, lengthCm: 108 },
    collections: ["highland-edit"], alt: ["Model in striped wide-leg trousers and a blue satin top against a blue wall", "Close view of the striped wide-leg trousers"],
  },
  {
    slug: "adama-dotted-polo", name: "Adama Dotted Polo", gender: "MEN", category: "t-shirts", price: 2800,
    colours: [C.white], sizes: M, material: "100% cotton piqu\u00e9", care: COTTON,
    fit: "Regular fit. Shown in white.",
    description: "A white cotton polo scattered with tiny dots, with a chest pocket and a collar that stays flat.",
    source: "OWN_LABEL", cost: 1100, flags: { new: true }, measure: { chestCm: 106, shoulderCm: 45, lengthCm: 72 },
    collections: ["off-duty"], alt: ["Model in a white dotted polo and blue jeans", "Close view of the dotted polo and its collar"],
  },
  {
    slug: "dembel-poplin-shirt", name: "Dembel Poplin Shirt", gender: "WOMEN", category: "shirts", price: 4200,
    colours: [C.sky, C.white], sizes: W, material: "100% cotton poplin", care: COTTON,
    fit: "Relaxed, cropped at the hip. Shown in sky.",
    description: "A crisp poplin shirt in pale blue with a chest pocket and full sleeves, cut short to wear untucked.",
    source: "OWN_LABEL", cost: 1700, flags: { new: true }, measure: { chestCm: 106, shoulderCm: 42, lengthCm: 62, sleeveCm: 60 },
    collections: ["considered-tailoring"], alt: ["Pale blue poplin shirt worn with black jeans", "Close view of the poplin collar and chest pocket"],
  },
  {
    slug: "hayk-cotton-short", name: "Hayk Cotton Short", gender: "MEN", category: "shorts", price: 2900,
    colours: [C.black], sizes: JEAN, material: "98% cotton, 2% elastane twill", care: COTTON,
    fit: "Mid rise; ends above the knee. Shown in black.",
    description: "A plain black twill short with slant pockets and a clean hem. Goes with every shirt you own.",
    source: "OWN_LABEL", cost: 1100, flags: { new: true }, measure: { waistCm: 76, hipCm: 102, lengthCm: 47 },
    collections: ["off-duty"], alt: ["Model in black cotton shorts and a patterned shirt in a vineyard", "Close view of the black cotton shorts"],
  },
  {
    slug: "gefersa-slingback-heel", name: "Gefersa Slingback Heel", gender: "WOMEN", category: "shoes", price: 7400,
    colours: [C.black], sizes: ["36", "37", "38", "39", "40", "41"], material: "Calf leather upper; leather lining; rubber sole", care: LEATHER,
    fit: "True to size. Heel 9 cm, platform 2 cm. Shown in black.",
    description: "An open-toe slingback in smooth black leather on a sturdy block heel, with a buckle at the ankle.",
    source: "PARTNER", supplier: "leather", flags: { new: true, featured: true },
    collections: ["leather-goods"], alt: ["Pair of black leather slingback block heels", "Close view of the slingback strap and block heel"],
  },
  {
    slug: "legedadi-shoulder-bag", name: "Legedadi Shoulder Bag", gender: "WOMEN", category: "bags", price: 9800,
    colours: [C.cognac], sizes: ["One size"], material: "Grained cowhide leather; cotton lining", care: LEATHER,
    fit: "Dimensions: 32 \u00d7 22 \u00d7 6 cm. Adjustable strap. Shown in cognac.",
    description: "A soft, slim shoulder bag with a curved double flap and an adjustable strap to wear long or across the body.",
    source: "PARTNER", supplier: "leather", flags: { new: true },
    collections: ["leather-goods"], alt: ["Cognac leather shoulder bag with a curved flap", "Close view of the grained leather and curved flap"],
  },
  {
    slug: "zengena-satin-cami", name: "Zengena Embroidered Cami", gender: "WOMEN", category: "tops", price: 3600,
    colours: [C.navy], sizes: W, material: "100% polyester satin", care: SATIN,
    fit: "Straight fit, adjustable straps. Shown in midnight.",
    description: "A midnight satin camisole with flowers embroidered at the neckline. Tuck it into denim or layer it under a blazer.",
    source: "PARTNER", supplier: "knit", flags: { new: true }, measure: { chestCm: 90, lengthCm: 62 },
    collections: ["after-dark"], alt: ["Midnight satin cami with embroidered flowers", "Close view of the embroidered flowers at the neckline"],
  },
  {
    slug: "yeka-leather-backpack", name: "Yeka Leather Backpack", gender: "UNISEX", category: "bags", price: 14900,
    colours: [C.black], sizes: ["One size"], material: "Grained cowhide leather; cotton lining", care: LEATHER,
    fit: "Dimensions: 30 \u00d7 40 \u00d7 14 cm; fits a 15-inch laptop. Shown in black.",
    description: "An everyday backpack in soft grained leather with a front zip pocket and two side pockets.",
    source: "PARTNER", supplier: "leather", flags: { new: true, featured: true },
    collections: ["leather-goods"], alt: ["Black grained leather backpack, front view", "Close view of the backpack front pocket and zip"],
  },

  // ── Women ────────────────────────────────────────────────────────────────
  {
    slug: "entoto-double-faced-wool-coat", name: "Entoto Double-Faced Wool Coat", gender: "WOMEN", category: "coats", price: 24800,
    colours: [C.camel, C.black], sizes: W, material: "80% wool, 20% polyamide; double-faced, unlined", care: WOOL,
    fit: "Relaxed through the body; falls below the knee. Shown in camel.",
    description: "A long, softly structured coat in double-faced wool, finished without a lining so it stays light on the shoulders. Notch lapels, a single-breasted front and deep welt pockets — the piece that sits over everything from knitwear to evening wear.",
    source: "PARTNER", supplier: "imports", flags: { new: true, featured: true }, measure: { chestCm: 104, shoulderCm: 41, lengthCm: 112, sleeveCm: 60 },
    collections: ["highland-edit", "considered-tailoring"], alt: ["Model in a long camel wool coat over a sage knit dress", "The camel coat worn open, seen from the front"],
  },
  {
    slug: "bole-soft-tailored-blazer", name: "Bole Soft-Tailored Blazer", gender: "WOMEN", category: "jackets", price: 14500,
    colours: [C.apricot, C.black], sizes: W, material: "68% viscose, 28% polyester, 4% elastane; lining 100% cupro", care: DRY,
    fit: "Relaxed, hip-length, with a soft shoulder. Shown in apricot.",
    description: "Tailoring without the stiffness: a single-button blazer with a fluid drape, slim notch lapels and a removable self-tie belt. Wear it belted over a fine knit or loose over a slip dress.",
    source: "OWN_LABEL", cost: 6200, flags: { new: true, featured: true }, measure: { chestCm: 98, shoulderCm: 40, lengthCm: 74, sleeveCm: 59 },
    collections: ["considered-tailoring"], alt: ["Model in an apricot soft-tailored blazer over a black roll-neck", "Close view of the apricot blazer and its tie belt"],
  },
  {
    slug: "tana-pleated-satin-blouse", name: "Tana Pleated Satin Blouse", gender: "WOMEN", category: "shirts", price: 7900,
    colours: [C.ivory], sizes: W, material: "100% polyester satin with a silk-like hand", care: SATIN,
    fit: "Relaxed fit; full sleeves gathered into ruffled cuffs. Shown in ivory.",
    description: "A fluid blouse with fine pin-tucked pleats down the front, a ruffled placket and softly gathered cuffs. It catches the light like silk and works tucked into tailoring or worn loose with wide trousers.",
    source: "PARTNER", supplier: "leather", flags: { new: true }, measure: { chestCm: 100, shoulderCm: 39, lengthCm: 66, sleeveCm: 60 },
    collections: ["highland-edit"], alt: ["Ivory satin blouse with pin-tucked pleats and ruffled cuffs", "Detail of the pleated front and ruffled placket"],
  },
  {
    slug: "wenchi-flared-tailored-trouser", name: "Wenchi Flared Tailored Trouser", gender: "WOMEN", category: "trousers", price: 8600,
    colours: [C.navy, C.black], sizes: W, material: "64% polyester, 32% viscose, 4% elastane", care: DRY,
    fit: "High rise, slim through the hip, gently flared to the floor. Shown in midnight.",
    description: "A long, clean-lined trouser with a high waist and a flare that lengthens the leg. Pressed creases, slant pockets and a hidden hook closure keep the silhouette sharp from desk to dinner.",
    source: "OWN_LABEL", cost: 3400, flags: { featured: true }, measure: { waistCm: 66, hipCm: 94, inseamCm: 84, lengthCm: 112 },
    collections: ["considered-tailoring"], alt: ["Model in midnight flared trousers and a white blouse in a white corridor", "The flared leg of the midnight trousers"],
  },
  {
    slug: "simien-ribbed-roll-neck", name: "Simien Ribbed Roll-Neck", gender: "WOMEN", category: "knitwear", price: 9400,
    colours: [C.ivory, C.oatmeal], sizes: ["S", "M", "L"], material: "70% wool, 30% cashmere", care: KNIT,
    fit: "Relaxed, longline; split side hems. Shown in ivory.",
    description: "A soft rib-knit roll-neck in a wool and cashmere blend, cut long with split side hems. Warm enough for cool highland evenings and light enough to layer under a coat.",
    source: "PARTNER", supplier: "knit", flags: { new: true }, measure: { chestCm: 108, lengthCm: 70, sleeveCm: 58 },
    collections: ["highland-edit"], alt: ["Ivory ribbed roll-neck on a hanger", "The ivory roll-neck styled with matching ribbed trousers"],
  },
  {
    slug: "langano-wrap-dress", name: "Langano Wrap Dress", gender: "WOMEN", category: "dresses", price: 12800,
    colours: [C.rosewood], sizes: W, material: "100% viscose crepe", care: "Hand wash cold or dry clean. Line dry in shade.",
    fit: "True wrap with a pinned front; midi length. Shown in rosewood.",
    description: "A sleeveless wrap dress in matte crepe with a deep shawl collar and a pinned, draped front. Wear it alone in the warmth or over a fine black knit when the evening cools.",
    source: "PARTNER", supplier: "leather", flags: { featured: true }, measure: { chestCm: 88, waistCm: 72, hipCm: 100, lengthCm: 116 },
    collections: ["highland-edit"], alt: ["Model in a rosewood wrap dress layered over a black top", "Detail of the draped front of the rosewood wrap dress"],
  },
  {
    slug: "awash-linen-midi-dress", name: "Awash Linen Midi Dress", gender: "WOMEN", category: "dresses", price: 10900,
    colours: [C.ecru], sizes: W, material: "100% washed linen", care: LINEN,
    fit: "Relaxed, with an elasticated waist; falls to mid-calf. Shown in ecru.",
    description: "An easy linen dress with short sleeves, a round neck and a gathered waist. Washed for softness, it gets better with every wear — made for long, warm days.",
    source: "OWN_LABEL", cost: 4300, flags: { new: true }, measure: { chestCm: 104, waistCm: 76, lengthCm: 120 },
    collections: ["highland-edit"], alt: ["Model in an ecru linen midi dress against a dark background", "Close view of the ecru linen dress"],
  },
  {
    slug: "sof-omar-satin-slip-dress", name: "Sof Omar Satin Slip Dress", gender: "WOMEN", category: "dresses", price: 11500,
    colours: [C.champagne, C.black], sizes: ["XS", "S", "M"], material: "100% polyester satin", care: SATIN,
    fit: "Bias cut; skims the body. Adjustable straps. Shown in champagne.",
    description: "A bias-cut slip dress with a soft cowl neck and fine adjustable straps. Fluid and understated: dress it with a blazer and flats, or alone for an evening out.",
    source: "PARTNER", supplier: "leather", flags: { statement: true }, measure: { chestCm: 84, waistCm: 72, hipCm: 96, lengthCm: 114 },
    collections: ["after-dark"], alt: ["Model in a champagne satin slip dress on a rocky hillside", "The champagne slip dress in motion"],
  },
  {
    slug: "abijatta-satin-column-gown", name: "Abijatta Satin Column Gown", gender: "WOMEN", category: "dresses", price: 21000,
    colours: [C.black], sizes: ["XS", "S", "M"], material: "95% polyester satin, 5% elastane", care: DRY,
    fit: "Fitted bodice, column skirt with a front split; floor length. Shown in black.",
    description: "An evening gown with a sweetheart neckline, gathered bodice and a column skirt that opens with a single split. Deliberately simple, so the cut and the sheen of the satin do the work.",
    source: "PARTNER", supplier: "imports", flags: { featured: true, statement: true }, measure: { chestCm: 82, waistCm: 66, hipCm: 92, lengthCm: 150 },
    collections: ["after-dark"], alt: ["Model in a black satin column gown in a studio", "Detail of the gathered bodice of the black gown"],
  },

  // ── Men ──────────────────────────────────────────────────────────────────
  {
    slug: "bale-two-piece-suit", name: "Bale Two-Piece Suit", gender: "MEN", category: "suits", price: 32000,
    colours: [C.navy, C.charcoal], sizes: ["46", "48", "50", "52", "54"], material: "98% wool, 2% elastane; lining 100% viscose", care: DRY,
    fit: "Tailored fit; two-button jacket, flat-front trousers. Shown in midnight.",
    description: "A two-piece suit in a fine wool with a touch of stretch. The jacket has notch lapels, a soft half-canvas front and working cuffs; the trousers are flat-fronted with a clean, tapered line. Sold as a set.",
    source: "PARTNER", supplier: "imports", flags: { featured: true, statement: true }, measure: { chestCm: 100, shoulderCm: 45, waistCm: 84, inseamCm: 82 },
    collections: ["considered-tailoring"], alt: ["Model in a midnight two-piece suit against a blush backdrop", "Closer view of the midnight suit jacket"],
  },
  {
    slug: "ziway-unstructured-blazer", name: "Ziway Unstructured Blazer", gender: "MEN", category: "jackets", price: 16500,
    colours: [C.oatmeal, C.navy], sizes: M, material: "55% linen, 45% cotton; unlined", care: DRY,
    fit: "Regular fit; natural shoulder, patch pockets. Shown in oatmeal.",
    description: "A soft, unlined blazer in a textured linen and cotton blend with patch pockets and a natural shoulder. Dresses up chinos, dresses down tailored trousers, and packs without fuss.",
    source: "OWN_LABEL", cost: 7100, flags: { new: true }, measure: { chestCm: 106, shoulderCm: 46, lengthCm: 76, sleeveCm: 64 },
    collections: ["considered-tailoring"], alt: ["Model in an oatmeal unstructured blazer over a striped shirt", "Detail of the oatmeal blazer's patch pocket and lapel"],
  },
  {
    slug: "hawassa-band-collar-linen-shirt", name: "Hawassa Band-Collar Linen Shirt", gender: "MEN", category: "shirts", price: 6400,
    colours: [C.ecru, C.white], sizes: M, material: "100% linen", care: LINEN,
    fit: "Relaxed fit; band collar, curved hem. Shown in ecru.",
    description: "A breathable linen shirt with a clean band collar and a curved hem that sits well tucked or loose. Sleeves roll easily for warm afternoons.",
    source: "OWN_LABEL", cost: 2500, flags: { new: true }, measure: { chestCm: 114, shoulderCm: 47, lengthCm: 76, sleeveCm: 63 },
    collections: ["highland-edit"], alt: ["Model in an ecru band-collar linen shirt outdoors", "Close view of the band collar and linen texture"],
  },
  {
    slug: "chebera-camel-overcoat", name: "Chebera Camel Overcoat", gender: "MEN", category: "coats", price: 26500,
    colours: [C.camel, C.charcoal], sizes: M, material: "70% wool, 20% polyamide, 10% cashmere; lining 100% viscose", care: WOOL,
    fit: "Relaxed fit; falls to the knee. Shown in camel.",
    description: "A single-breasted overcoat in a wool and cashmere blend with notch lapels and a clean, relaxed line. The kind of coat that makes a roll-neck and trousers look finished.",
    source: "PARTNER", supplier: "imports", flags: { new: true, featured: true }, measure: { chestCm: 116, shoulderCm: 48, lengthCm: 104, sleeveCm: 65 },
    collections: ["highland-edit", "considered-tailoring"], alt: ["Model in a camel overcoat over a brown roll-neck", "The camel overcoat, front view"],
  },
  {
    slug: "danakil-double-breasted-coat", name: "Danakil Double-Breasted Coat", gender: "MEN", category: "coats", price: 28000,
    colours: [C.stone], sizes: M, material: "75% wool, 25% polyamide; lining 100% viscose", care: WOOL,
    fit: "Regular fit; double-breasted with a half belt at the back. Shown in stone.",
    description: "A double-breasted coat in a brushed wool with peak lapels, flap pockets and a half belt. Strong lines in a soft colour.",
    source: "PARTNER", supplier: "imports", flags: { statement: true }, measure: { chestCm: 112, shoulderCm: 47, lengthCm: 102, sleeveCm: 65 },
    collections: ["considered-tailoring"], alt: ["Model in a stone double-breasted coat on a city street", "Closer view of the stone coat's lapels and buttons"],
  },
  {
    slug: "menagesha-cable-knit-crew", name: "Menagesha Cable-Knit Crew", gender: "MEN", category: "knitwear", price: 9800,
    colours: [C.oatmeal, C.charcoal], sizes: M, material: "100% wool", care: KNIT,
    fit: "Regular fit; ribbed neck, cuffs and hem. Shown in oatmeal.",
    description: "A classic cable-knit crew in pure wool, with traditional cable and diamond patterns down the front and sleeves. Substantial, warm and built to last.",
    source: "PARTNER", supplier: "knit", flags: { new: true }, measure: { chestCm: 110, lengthCm: 70, sleeveCm: 64 },
    collections: ["highland-edit"], alt: ["Model wearing an oatmeal cable-knit crew neck sweater", "Detail of the cable pattern on the oatmeal sweater"],
  },
  {
    slug: "gibe-pleated-wool-trouser", name: "Gibe Pleated Wool Trouser", gender: "MEN", category: "trousers", price: 8900,
    colours: [C.taupe, C.charcoal], sizes: ["30", "32", "34", "36"], material: "80% wool, 20% polyester", care: DRY,
    fit: "High rise; double front pleats; straight, full leg. Shown in taupe.",
    description: "Generously cut trousers with double pleats and a pressed crease, in a soft wool blend. Wear with the matching tone of knitwear for a quietly tailored look.",
    source: "OWN_LABEL", cost: 3600, flags: { featured: true }, measure: { waistCm: 82, hipCm: 108, inseamCm: 80, lengthCm: 108 },
    collections: ["considered-tailoring"], alt: ["Model in taupe pleated wool trousers and a matching jacket", "Detail of the double pleats on the taupe trousers"],
  },
  {
    slug: "abay-ribbed-roll-neck", name: "Abay Ribbed Roll-Neck", gender: "MEN", category: "knitwear", price: 7600,
    colours: [C.burgundy, C.black], sizes: M, material: "100% merino wool", care: KNIT,
    fit: "Slim fit; fine rib throughout. Shown in burgundy.",
    description: "A slim roll-neck in fine-rib merino. Under a coat or alone with tailored trousers, it is the smart-casual piece that works across the week.",
    // Deliberately not measured yet: demonstrates the honest "not measured" message on the product page.
    source: "PARTNER", supplier: "knit", flags: { new: true },
    collections: ["highland-edit"], alt: ["Model in a burgundy ribbed roll-neck and black trousers", "Detail of the burgundy fine-rib knit"],
  },

  // ── Bags, shoes and accessories ──────────────────────────────────────────
  {
    slug: "tana-structured-shoulder-bag", name: "Tana Structured Shoulder Bag", gender: "WOMEN", category: "bags", price: 18900,
    colours: [C.taupe], sizes: ["One size"], material: "Croc-embossed cowhide leather; suede lining; gold-tone hardware", care: LEATHER,
    fit: "Dimensions: 26 × 24 × 12 cm. Adjustable shoulder strap, 60–70 cm drop. Shown in taupe.",
    description: "A structured bag in croc-embossed leather with a fold-over flap, an open side profile and a long shoulder strap. Fits a phone, wallet and the essentials of the day.",
    source: "PARTNER", supplier: "leather", flags: { featured: true, statement: true }, collections: ["leather-goods"],
    alt: ["Taupe croc-embossed shoulder bag on a pale pedestal", "Detail of the croc-embossed leather flap"],
  },
  {
    slug: "hora-flap-shoulder-bag", name: "Hora Flap Shoulder Bag", gender: "WOMEN", category: "bags", price: 13900,
    colours: [C.sage, C.black], sizes: ["One size"], material: "Smooth cowhide leather; microfibre lining", care: LEATHER,
    fit: "Dimensions: 24 × 14 × 8 cm. Short shoulder strap. Shown in sage.",
    description: "A compact shoulder bag with a trapezoid shape, a clean flap and a short strap that sits neatly under the arm. Minimal, polished and easy to carry from day to evening.",
    source: "PARTNER", supplier: "leather", flags: { new: true }, collections: ["leather-goods"],
    alt: ["Sage leather flap shoulder bag on a linen throw", "Close view of the sage bag's flap and strap"],
  },
  {
    slug: "awash-structured-tote", name: "Awash Structured Tote", gender: "UNISEX", category: "bags", price: 15600,
    colours: [C.cognac], sizes: ["One size"], material: "Full-grain pull-up leather; unlined", care: LEATHER,
    fit: "Dimensions: 38 × 36 × 12 cm. Handle drop 24 cm; fits a 14-inch laptop. Shown in cognac.",
    description: "A generous tote in full-grain pull-up leather that develops a rich patina with use. Riveted handles and an unlined interior keep it honest and hard-wearing.",
    source: "PARTNER", supplier: "leather", flags: { new: true, featured: true }, collections: ["leather-goods"],
    alt: ["Cognac leather tote hanging on a wall hook", "Detail of the riveted handles and pull-up leather"],
  },
  {
    slug: "koka-leather-sneaker", name: "Koka Leather Sneaker", gender: "UNISEX", category: "shoes", price: 9900,
    colours: [C.white], sizes: ["39", "40", "41", "42", "43", "44", "45"], material: "Smooth calf leather upper; leather lining; rubber cup sole", care: "Wipe clean with a damp cloth. Use a leather protector. Replace laces as needed.",
    fit: "True to size. Shown in white.",
    description: "A minimal low-top sneaker in smooth white leather with tonal laces and a stitched cup sole. Nothing extra — just clean lines that go with tailoring and denim alike.",
    source: "OWN_LABEL", cost: 4100, flags: { new: true }, collections: ["leather-goods"],
    alt: ["White leather low-top sneakers", "Close view of the white sneaker's laces and stitching"],
  },
  {
    slug: "dinsho-penny-loafer", name: "Dinsho Penny Loafer", gender: "MEN", category: "shoes", price: 11800,
    colours: [C.cognac, C.black], sizes: ["40", "41", "42", "43", "44", "45"], material: "Burnished calf leather upper and lining; leather sole with rubber heel", care: LEATHER,
    fit: "True to size; slightly narrow — size up for a wide foot. Shown in cognac.",
    description: "A classic penny loafer in hand-burnished calf leather with a moc-toe seam and a slim leather sole. Wears in, not out.",
    source: "PARTNER", supplier: "leather", flags: { featured: true }, collections: ["leather-goods"],
    alt: ["Pair of cognac penny loafers on a dark stool", "Close view of the burnished cognac leather"],
  },
  {
    slug: "sodere-woven-leather-belt", name: "Sodere Woven Leather Belt", gender: "UNISEX", category: "accessories", price: 3900,
    colours: [C.cognac], sizes: ["85", "90", "95", "100"], material: "Braided calf leather; brushed metal buckle", care: LEATHER,
    fit: "Width 3.5 cm. Size = waist in cm; fits any hole along the weave. Shown in cognac.",
    description: "A braided leather belt with a brushed buckle. The woven body means it fastens at any point, so it always sits exactly right.",
    source: "PARTNER", supplier: "leather", collections: ["leather-goods"],
    alt: ["Cognac woven leather belts coiled on a white cylinder", "Detail of the woven leather and brushed buckle"],
  },
  {
    slug: "bishoftu-minimal-watch", name: "Bishoftu Minimal Watch", gender: "UNISEX", category: "accessories", price: 14500,
    colours: [C.silver], sizes: ["One size"], material: "Brushed stainless-steel case, 38 mm; mineral glass; leather strap", care: "Water resistant to 3 ATM (splashes only). Keep the leather strap dry.",
    fit: "Case 38 mm; strap fits 15–20 cm wrists. Shown in silver with a black strap.",
    description: "A clean, numeral dial in brushed steel with a single blue seconds hand and a soft black leather strap. Quiet enough for every day.",
    source: "OWN_LABEL", cost: 5800, flags: { new: true }, collections: ["leather-goods"],
    alt: ["Minimal silver watch with a white numeral dial on a black leather strap", "Close view of the watch dial and blue seconds hand"],
  },
];

export const DEMO_COLLECTIONS = [
  { slug: "off-duty", name: "Off Duty", description: "Heavy hoodies, easy denim and tees for the days in between.", imageUrl: "/demo/campaign/off-duty-portrait.webp" },
  { slug: "highland-edit", name: "The Highland Edit", description: "The new season: soft tailoring, fine knits and linen in the colours of the highlands at dusk.", imageUrl: "/demo/campaign/hero.webp" },
  { slug: "considered-tailoring", name: "Considered Tailoring", description: "Suits, coats and trousers cut with care, for the working week and beyond.", imageUrl: "/demo/products/bale-two-piece-suit-1.webp" },
  { slug: "after-dark", name: "After Dark", description: "Satin, sheen and a few statement pieces for evenings out.", imageUrl: "/demo/products/abijatta-satin-column-gown-1.webp" },
  { slug: "leather-goods", name: "Leather Goods", description: "Bags, shoes, belts and a watch: the finishing pieces.", imageUrl: "/demo/products/awash-structured-tote-1.webp" },
];

export const DEMO_SUPPLIERS = {
  leather: { name: "Demo Partner · Addis Leather Atelier", type: "LOCAL" as const, agreement: { name: "Demo consignment terms (30%)", type: "CONSIGNMENT" as const, commissionBps: 3000 } },
  knit: { name: "Demo Partner · Highland Knit Studio", type: "LOCAL" as const, agreement: { name: "Demo commission terms (25%)", type: "COMMISSION" as const, commissionBps: 2500 } },
  imports: { name: "Demo Partner · Tailoring Imports", type: "INTERNATIONAL" as const, agreement: { name: "Demo wholesale terms", type: "WHOLESALE" as const, commissionBps: null } },
};

/** "Styled by our team" outfits (demonstration). */
export const DEMO_OUTFITS: [string, string[]][] = [
  ["legehar-heavyweight-hoodie", ["akaki-straight-jean", "jemo-knit-runner"]],
  ["guna-mock-neck-knit", ["adaba-ribbed-midi-skirt", "legedadi-shoulder-bag"]],
  ["kolfe-leather-jacket", ["semera-cropped-tee", "arba-straight-jean", "gefersa-slingback-heel"]],
  ["mojo-leather-jacket", ["adama-dotted-polo", "burayu-slim-jean", "koka-leather-sneaker"]],
  ["entoto-double-faced-wool-coat", ["simien-ribbed-roll-neck", "wenchi-flared-tailored-trouser", "tana-structured-shoulder-bag"]],
  ["bole-soft-tailored-blazer", ["tana-pleated-satin-blouse", "wenchi-flared-tailored-trouser"]],
  ["sof-omar-satin-slip-dress", ["bole-soft-tailored-blazer", "hora-flap-shoulder-bag"]],
  ["chebera-camel-overcoat", ["abay-ribbed-roll-neck", "gibe-pleated-wool-trouser", "dinsho-penny-loafer"]],
  ["ziway-unstructured-blazer", ["hawassa-band-collar-linen-shirt", "gibe-pleated-wool-trouser", "koka-leather-sneaker"]],
  ["bale-two-piece-suit", ["hawassa-band-collar-linen-shirt", "dinsho-penny-loafer", "sodere-woven-leather-belt"]],
];
