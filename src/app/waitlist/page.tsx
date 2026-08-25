import type { Metadata } from "next";
import { AavarMark } from "@/components/brand/Logo";
import { WaitlistForm } from "@/components/shop/WaitlistForm";
import { Reveal } from "@/components/chrome/Reveal";
import { DropMeter } from "@/components/shop/DropMeter";
import { brand, drop, waLink } from "@/lib/brand";
import { stockSnapshot, dropTotals } from "@/lib/stock-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Early access",
  description: `${drop.designs} designs, ${drop.unitsPerDesign} of each. Join the list and see DROP 002 before it's public.`,
  alternates: { canonical: "/waitlist" },
};

/**
 * EARLY ACCESS.
 *
 * The launch plan routes people here from Instagram DMs, WhatsApp and the bio
 * link, so the page has to work as a standalone landing surface: it states the
 * offer, proves the scarcity with a real counter, and asks for one field.
 */
export default async function WaitlistPage() {
  const snapshot = await stockSnapshot();
  const totals = dropTotals(snapshot);
  const soldOut = totals.available <= 0;

  return (
    <div className="veil min-h-dvh">
      <div className="shell grid gap-14 pb-24 pt-32 md:grid-cols-2 md:items-center md:gap-20 md:pt-44">
        <Reveal>
          <AavarMark size={72} luminous />

          <p className="label mt-9 text-noor">Early access</p>
          <h1 className="display-sm mt-5">
            {soldOut ? (
              <>
                {drop.code} is gone.
                <br />
                Be first for {drop.name === "ORIGIN" ? "DROP 002" : "the next"}.
              </>
            ) : (
              <>
                {drop.unitsPerDesign} of each design.
                <br />
                Then it&rsquo;s gone.
              </>
            )}
          </h1>

          <p className="mt-7 max-w-md text-base leading-relaxed text-ash">
            {drop.designs} designs across the five stages of the journey.{" "}
            {drop.designs * drop.unitsPerDesign} pieces in the entire drop. No restocks, no
            countdown theatre — when the allocation is claimed, the design retires.
          </p>

          <DropMeter
            sold={totals.sold}
            allocated={totals.allocated}
            className="mt-10 max-w-md"
          />

          <div className="mt-10 border-t border-slate pt-8">
            <p className="label-sm text-ash">Or reach us directly</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
              <a
                href={waLink(`Hi ${brand.name} — I'd like early access to ${drop.code}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="label text-bone transition-colors hover:text-noor"
              >
                WhatsApp →
              </a>
              <a
                href={`https://instagram.com/${brand.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="label text-bone transition-colors hover:text-noor"
              >
                Instagram DM →
              </a>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <WaitlistForm source="waitlist_page" />
        </Reveal>
      </div>
    </div>
  );
}
