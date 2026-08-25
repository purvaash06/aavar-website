import Link from "next/link";
import { AavarMark, AavarWordmark } from "@/components/brand/Logo";
import { WaitlistForm } from "@/components/shop/WaitlistForm";
import { brand, drop } from "@/lib/brand";

const columns = [
  {
    heading: "Shop",
    links: [
      { href: "/drop/001", label: `${drop.code} — ${drop.name}` },
      { href: "/lookbook", label: "Lookbook" },
      { href: "/waitlist", label: "Early access" },
      { href: "/size-guide", label: "Size guide" },
    ],
  },
  {
    heading: "House",
    links: [
      { href: "/story", label: "The journey" },
      { href: "/story#founder", label: "Why AAVAR exists" },
      { href: "/story#noorvansh", label: "NOORVANSH" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    heading: "Care",
    links: [
      { href: "/policies/shipping", label: "Shipping" },
      { href: "/policies/returns", label: "Returns & exchange" },
      { href: "/policies/privacy", label: "Privacy" },
      { href: "/policies/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate bg-void">
      {/* Waitlist capture in the footer as well as on its own page: the plan
          treats list size as a secondary KPI, and the people most likely to
          join are the ones who read to the bottom. */}
      <div className="border-b border-slate">
        <div className="shell grid gap-10 py-14 md:grid-cols-[1fr_minmax(0,26rem)] md:items-center md:py-16">
          <div>
            <p className="label text-noor">Early access</p>
            <h2 className="display-sm mt-4 max-w-lg">
              {drop.unitsPerDesign} of each design. Then it&rsquo;s gone.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ash">
              No restocks, no countdown theatre. Join the list and you&rsquo;ll get the next drop
              before it&rsquo;s public.
            </p>
          </div>
          <WaitlistForm source="footer" compact />
        </div>
      </div>

      <div className="shell grid gap-12 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:py-16">
        <div>
          <div className="flex flex-col items-start text-bone">
            <AavarMark size={44} luminous />
            <AavarWordmark size={14} className="mt-3" />
          </div>
          <p className="label-sm mt-4 text-ash">{brand.tagline}</p>
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-ash">{brand.essence}</p>

          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
            <a
              href={`https://instagram.com/${brand.instagram}`}
              className="label text-ash transition-colors hover:text-bone"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
            <a
              href={`https://youtube.com/${brand.youtube}`}
              className="label text-ash transition-colors hover:text-bone"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube
            </a>
            <a
              href={`https://wa.me/${brand.whatsapp}`}
              className="label text-ash transition-colors hover:text-bone"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </div>
        </div>

        {columns.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h3 className="label text-bone">{col.heading}</h3>
            <ul className="mt-5 space-y-3">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-ash transition-colors hover:text-bone"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-slate">
        <div className="shell flex flex-col gap-3 py-6 text-xs text-ash md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
          </p>
          <p className="label-sm">
            {brand.name} → {brand.successor.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
