import { drop } from "@/lib/brand";
import type { Product, Size } from "@/lib/types";

/**
 * DROP 001 — ORIGIN.
 *
 * PLACEHOLDER DATA. Every name, price, fabric and story below is invented to
 * make the storefront complete and demonstrable. Replace this file — and only
 * this file — with the real collection. Nothing else in the codebase hardcodes
 * a product.
 *
 * The ten designs are two per stage of the journey, so the collection reads as
 * the brand argument rather than as a rail of unrelated tees. That mapping is
 * load-bearing: /drop/001 groups by stage, and the PDP cross-sells the other
 * piece from the same stage.
 *
 * When you swap in real products, keep:
 *   - exactly `drop.designs` entries
 *   - each `allocation` summing to exactly `drop.unitsPerDesign`
 * Both are asserted at the bottom of this file and will fail the build.
 */

/**
 * Size curves for a 24-unit allocation.
 *
 * Indian menswear D2C skews M/L hard. Putting six XS into a 24-unit run is how
 * a drop ends up "sold out" with a third of it unsellable.
 */
const regular: Record<Size, number> = { XS: 1, S: 4, M: 7, L: 7, XL: 4, XXL: 1 };
const oversized: Record<Size, number> = { XS: 0, S: 3, M: 6, L: 7, XL: 5, XXL: 3 };
const outerwear: Record<Size, number> = { XS: 0, S: 3, M: 7, L: 7, XL: 5, XXL: 2 };

const CARE_JERSEY = [
  "Machine wash cold, inside out, with like colours",
  "Do not bleach. Do not tumble dry",
  "Warm iron on the reverse — never directly on the print",
] as const;

const CARE_HEAVY = [
  "Machine wash cold, inside out, gentle cycle",
  "Do not bleach. Dry flat in shade",
  "Warm iron on the reverse. Do not iron embroidery",
] as const;

export const products: readonly Product[] = [
  /* ── MAYA — the veil ────────────────────────────────────────────────────── */
  {
    slug: "veil",
    sku: "AV-O1-VEIL",
    name: "VEIL",
    stage: "maya",
    category: "oversized",
    tagline: "What you see is not the thing",
    story:
      "The first piece in the collection is the one you can barely read. Tonal print on tonal ground — the graphic only resolves when the light hits it at an angle, and disappears again when you move. You will be asked what it says. That is the garment working.",
    price: 1499,
    colourway: "Void Black",
    swatch: "#0D0D10",
    fabric: "240 GSM combed cotton, bio-washed",
    fit: "Oversized — drop shoulder, boxy body",
    details: [
      "Tonal water-based print, front and back",
      "Woven AAVAR neck label — no printed tag",
      "Ribbed collar with taped shoulder seams",
    ],
    care: CARE_JERSEY,
    allocation: oversized,
  },
  {
    slug: "mirage",
    sku: "AV-O1-MRGE",
    name: "MIRAGE",
    stage: "maya",
    category: "tee",
    tagline: "The world as it presents itself",
    story:
      "A heat-reactive graphic that shifts a half-shade in direct sun and settles back indoors. Borrowed from the oldest idea in the collection: that the world you are shown is a rendering, not the thing itself.",
    price: 1349,
    colourway: "Ash Grey",
    swatch: "#3A3A3F",
    fabric: "190 GSM combed cotton jersey",
    fit: "Regular — true to size",
    details: [
      "Photochromic screen print at chest",
      "Woven AAVAR neck label",
      "Side-seam construction",
    ],
    care: CARE_JERSEY,
    allocation: regular,
  },

  /* ── AWARENESS — the crack in the veil ──────────────────────────────────── */
  {
    slug: "wake",
    sku: "AV-O1-WAKE",
    name: "WAKE",
    stage: "awareness",
    category: "oversized",
    tagline: "The first question you ask yourself",
    story:
      "Cut in the heaviest jersey in the drop, because the moment you notice the veil is not a light one. The back carries a single line in Devanagari, set small enough that reading it requires standing closer than is comfortable.",
    price: 1599,
    colourway: "Bone",
    swatch: "#D8D2C4",
    fabric: "260 GSM heavyweight cotton, garment dyed",
    fit: "Oversized — drop shoulder",
    details: [
      "Devanagari back print, single colour",
      "Embroidered mark at left chest",
      "Garment dyed — expect a half-shade of variation",
    ],
    care: CARE_HEAVY,
    allocation: oversized,
  },
  {
    slug: "first-light",
    sku: "AV-O1-FRST",
    name: "FIRST LIGHT",
    stage: "awareness",
    category: "tee",
    tagline: "Nothing has changed yet. Everything is about to",
    story:
      "The only piece in ORIGIN that uses gold. A single foil star at the centre chest, the size of a thumbnail, positioned where the sternum is. Restraint is the entire design.",
    price: 1299,
    colourway: "Void Black",
    swatch: "#0D0D10",
    fabric: "190 GSM combed cotton jersey",
    fit: "Regular — true to size",
    details: [
      "Gold foil star transfer at centre chest",
      "Woven AAVAR neck label",
      "Double-needle hem",
    ],
    care: CARE_JERSEY,
    allocation: regular,
  },

  /* ── KARMA — you burn, you build ────────────────────────────────────────── */
  {
    slug: "pyre",
    sku: "AV-O1-PYRE",
    name: "PYRE",
    stage: "karma",
    category: "hoodie",
    tagline: "You burn. You build",
    story:
      "The heaviest thing AAVAR makes. Acid-washed so no two are identical, with a burnout graphic across the back that looks like it survived something. It is meant to.",
    price: 2699,
    compareAt: 3199,
    colourway: "Burnt Ash",
    swatch: "#4A342B",
    fabric: "400 GSM brushed fleece, acid washed",
    fit: "Oversized — dropped shoulder, ribbed cuffs",
    details: [
      "Acid wash — every piece is uniquely marked",
      "Discharge back print",
      "Metal-tipped drawcords, embossed mark",
      "Kangaroo pocket with hidden divider",
    ],
    care: CARE_HEAVY,
    allocation: outerwear,
  },
  {
    slug: "reckoning",
    sku: "AV-O1-RCKN",
    name: "RECKONING",
    stage: "karma",
    category: "oversized",
    tagline: "Every choice, standing in front of you",
    story:
      "A full-back print of the karma panel from the AAVAR storyboard — the figure facing its own actions. The largest graphic in the collection, printed edge to edge with no border.",
    price: 1699,
    colourway: "Void Black",
    swatch: "#0D0D10",
    fabric: "240 GSM combed cotton, bio-washed",
    fit: "Oversized — drop shoulder, boxy body",
    details: [
      "Full-back plastisol print, four-colour",
      "Embroidered mark at left chest",
      "Ribbed collar with taped shoulder seams",
    ],
    care: CARE_JERSEY,
    allocation: oversized,
  },

  /* ── BECOMING — the stage you can enter today ───────────────────────────── */
  {
    slug: "origin",
    sku: "AV-O1-ORGN",
    name: "ORIGIN",
    stage: "becoming",
    category: "tee",
    tagline: "The piece the collection is named for",
    story:
      "The mark, embroidered at full scale across the chest — the circle, the star, the spark, the path. No print anywhere on the garment. If you only ever own one AAVAR piece, the brief was that it should be this one.",
    price: 1499,
    colourway: "Void Black",
    swatch: "#0D0D10",
    fabric: "220 GSM combed cotton, enzyme washed",
    fit: "Regular — true to size",
    details: [
      "Full-chest embroidery, 11,000 stitches",
      "Woven AAVAR neck label and hem flag",
      "Numbered hangtag — 1 of 24",
    ],
    care: CARE_HEAVY,
    allocation: regular,
  },
  {
    slug: "ascent",
    sku: "AV-O1-ASCN",
    name: "ASCENT",
    stage: "becoming",
    category: "shirt",
    tagline: "Not arrival. Motion",
    story:
      "A boxy camp-collar shirt in washed twill, with the ascension triangle broken into panels across the placket. The only piece in ORIGIN you can wear to something formal without explaining yourself.",
    price: 2199,
    colourway: "Slate",
    swatch: "#2E3238",
    fabric: "Washed cotton twill, 160 GSM",
    fit: "Boxy — camp collar, straight hem",
    details: [
      "Panelled placket detail",
      "Horn-effect buttons, tonal",
      "Embroidered mark at back yoke",
    ],
    care: CARE_HEAVY,
    allocation: outerwear,
  },

  /* ── LEGACY — the light that remains ────────────────────────────────────── */
  {
    slug: "noor",
    sku: "AV-O1-NOOR",
    name: "NOOR",
    stage: "legacy",
    category: "hoodie",
    tagline: "The light within",
    story:
      "Named for what comes after AAVAR. Bone fleece with the star worked in gold thread at the back neck, small enough that most people will never notice it. The ones who do will already know what it means.",
    price: 2899,
    colourway: "Bone",
    swatch: "#D8D2C4",
    fabric: "380 GSM brushed fleece, garment dyed",
    fit: "Relaxed — ribbed cuffs and hem",
    details: [
      "Gold-thread embroidery at back neck",
      "Tonal chest embroidery",
      "Metal-tipped drawcords, embossed mark",
    ],
    care: CARE_HEAVY,
    allocation: outerwear,
  },
  {
    slug: "lineage",
    sku: "AV-O1-LNGE",
    name: "LINEAGE",
    stage: "legacy",
    category: "oversized",
    tagline: "The light that carries forward",
    story:
      "The closing piece. A vertical column of the five stages printed down the spine — Maya to Legacy — reading from hem to collar, so it is only complete when you are standing up straight.",
    price: 1599,
    colourway: "Deep Indigo",
    swatch: "#232B45",
    fabric: "240 GSM combed cotton, bio-washed",
    fit: "Oversized — drop shoulder, boxy body",
    details: [
      "Spine print, five panels",
      "Embroidered mark at left chest",
      "Numbered hangtag — 1 of 24",
    ],
    care: CARE_JERSEY,
    allocation: oversized,
  },
] as const;

/* ── Derived lookups ──────────────────────────────────────────────────────── */

export const bySlug = new Map(products.map((p) => [p.slug, p]));

export const getProduct = (slug: string): Product | undefined => bySlug.get(slug);

export const allocationOf = (p: Product): number =>
  Object.values(p.allocation).reduce((sum, n) => sum + (n ?? 0), 0);

/** Sizes this design was actually cut in, in canonical order. */
export const sizesOf = (p: Product): Size[] =>
  (["XS", "S", "M", "L", "XL", "XXL"] as const).filter((s) => (p.allocation[s] ?? 0) > 0);

export const totalUnits = products.reduce((sum, p) => sum + allocationOf(p), 0);

export const stageOrder = ["maya", "awareness", "karma", "becoming", "legacy"] as const;

export const productsByStage = stageOrder.map((stage) => ({
  stage,
  items: products.filter((p) => p.stage === stage),
}));

/** The other piece from the same stage — the PDP cross-sell. */
export const siblingOf = (p: Product): Product | undefined =>
  products.find((o) => o.stage === p.stage && o.slug !== p.slug);

/**
 * Invariants.
 *
 * These run at module load, which means they run during `next build`. The
 * storefront tells every visitor that there are ten designs and twenty-four of
 * each; a typo in an allocation would quietly make that false, and "no
 * artificial scarcity" is the one promise this brand cannot break on day one.
 */
if (products.length !== drop.designs) {
  throw new Error(
    `Catalogue has ${products.length} designs but brand.ts declares ${drop.designs}.`,
  );
}

for (const p of products) {
  const units = allocationOf(p);
  if (units !== drop.unitsPerDesign) {
    throw new Error(
      `${p.slug}: allocation totals ${units}, expected ${drop.unitsPerDesign}.`,
    );
  }
}

const slugs = new Set(products.map((p) => p.slug));
if (slugs.size !== products.length) {
  throw new Error("Catalogue contains duplicate slugs.");
}
