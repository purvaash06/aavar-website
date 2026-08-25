"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AavarInline } from "@/components/brand/Logo";
import { useCart } from "@/lib/cart";
import { drop } from "@/lib/brand";

/**
 * Site header.
 *
 * Transparent over the hero and solid once you leave it, so the drop title gets
 * the full viewport on landing. The scroll listener is passive and only ever
 * flips a boolean — the styling is CSS, not JS, so a fast scroll can't stack up
 * layout work.
 */

const nav = [
  { href: "/drop/001", label: `${drop.code}` },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/story", label: "Story" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { units, open, ready } = useCart();
  const pathname = usePathname();

  // Only the home page has a full-bleed hero to sit over.
  const overHero = pathname === "/";

  // Derived rather than stored: every page except home starts solid, so there
  // is nothing to synchronise on mount.
  const solid = !overHero || scrolled || menuOpen;

  useEffect(() => {
    if (!overHero) return;

    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.7);

    // Catch a restored scroll position on back/forward, where no scroll event
    // fires. rAF rather than a direct call so this lands after paint.
    const frame = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [overHero]);

  // Lock the page behind the open menu.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${
        solid
          ? "border-b border-slate bg-void/92 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="shell flex h-16 items-center justify-between gap-6 md:h-20">
        <Link href="/" aria-label="AAVAR — home" className="shrink-0 text-bone">
          <AavarInline size={22} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-9 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`label transition-colors hover:text-bone ${
                pathname.startsWith(item.href) ? "text-noor" : "text-ash"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/waitlist" className="label hidden text-ash transition-colors hover:text-bone sm:block">
            Early access
          </Link>

          <button
            type="button"
            onClick={open}
            className="label border border-slate px-4 py-2.5 text-bone transition-colors hover:border-bone"
            aria-label={`Open bag — ${units} ${units === 1 ? "piece" : "pieces"}`}
          >
            BAG
            {/* Suppressed until localStorage is read; otherwise the server
                renders (0) and the client renders (2) on the same paint. */}
            <span className="num ml-2 text-noor" suppressHydrationWarning>
              {ready ? units : 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center border border-slate md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <span className="relative block h-[9px] w-4">
              <span
                className={`absolute left-0 block h-px w-4 bg-bone transition-transform duration-300 ${
                  menuOpen ? "top-1 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 block h-px w-4 bg-bone transition-transform duration-300 ${
                  menuOpen ? "top-1 -rotate-45" : "top-2"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-nav"
        hidden={!menuOpen}
        className="border-t border-slate bg-void md:hidden"
      >
        <nav aria-label="Mobile" className="shell flex flex-col py-4">
          {[...nav, { href: "/waitlist", label: "Early access" }].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              // Closed here rather than in an effect on pathname: the menu holds
              // only links, so the click is the navigation.
              onClick={() => setMenuOpen(false)}
              className="label border-b border-slate py-5 text-bone last:border-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
