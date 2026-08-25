import type { Metadata } from "next";
import { AavarMark } from "@/components/brand/Logo";
import { brand, commerce, waLink } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Contact",
  description: `Reach ${brand.name} on WhatsApp, Instagram or email.`,
  alternates: { canonical: "/contact" },
};

/**
 * Contact.
 *
 * WhatsApp first, because that is where Indian D2C customer service actually
 * happens and a contact form that lands in an unwatched inbox is worse than no
 * form at all. The registered business details are here because the payment
 * gateway's review looks for them.
 */
export default function ContactPage() {
  return (
    <div className="shell pb-24 pt-32 md:pt-44">
      <div className="mx-auto max-w-2xl">
        <AavarMark size={56} luminous />
        <h1 className="display-sm mt-9">Talk to us</h1>
        <p className="mt-5 text-base leading-relaxed text-ash">
          A real person answers. Usually within a few hours, always the same day.
        </p>

        <div className="mt-12 grid gap-px border border-slate bg-slate sm:grid-cols-2">
          <a
            href={waLink(`Hi ${brand.name} —`)}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-void p-7 transition-colors hover:bg-smoke"
          >
            <p className="label text-noor">WhatsApp</p>
            <p className="num mt-4 text-bone">{brand.whatsappDisplay}</p>
            <p className="mt-3 text-sm text-ash">
              Fastest. Order questions, sizing, exchanges.
            </p>
          </a>

          <a
            href={`mailto:${brand.email}`}
            className="group bg-void p-7 transition-colors hover:bg-smoke"
          >
            <p className="label text-noor">Email</p>
            <p className="mt-4 break-all text-bone">{brand.email}</p>
            <p className="mt-3 text-sm text-ash">For anything that needs a paper trail.</p>
          </a>

          <a
            href={`https://instagram.com/${brand.instagram}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-void p-7 transition-colors hover:bg-smoke"
          >
            <p className="label text-noor">Instagram</p>
            <p className="mt-4 text-bone">@{brand.instagram}</p>
            <p className="mt-3 text-sm text-ash">DMs open. Drops announced here first.</p>
          </a>

          <div className="bg-void p-7">
            <p className="label text-noor">Response time</p>
            <p className="mt-4 text-bone">Same day</p>
            <p className="mt-3 text-sm text-ash">
              Dispatch in {commerce.dispatchDays}, delivery in {commerce.deliveryDays}.
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-slate pt-8">
          <h2 className="label text-bone">Registered business</h2>
          <address className="mt-4 text-sm not-italic leading-relaxed text-ash">
            {brand.legalName}
            <br />
            {brand.address}
            <br />
            GSTIN: <span className="num">{brand.gstin}</span>
          </address>
        </div>
      </div>
    </div>
  );
}
