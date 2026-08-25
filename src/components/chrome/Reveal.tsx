"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

/**
 * Reveal on scroll.
 *
 * The hidden state is painted by CSS on the server (see `[data-reveal]` in
 * globals.css), so there is no flash of laid-out content before hydration. This
 * component's only job is flipping `data-shown` once, then disconnecting.
 *
 * Deliberately not a motion library. The whole site's animation vocabulary is
 * one 900ms fade-and-rise; importing Framer Motion for that would cost more
 * than it does.
 */

type Props = {
  children: ReactNode;
  /** Stagger within a group, in ms. */
  delay?: number;
  as?: ElementType;
  className?: string;
  /** Anchor target — the journey sections are deep-linked from /drop/001. */
  id?: string;
};

export function Reveal({ children, delay = 0, as: Tag = "div", className, id }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Already in view on load (above the fold, or a deep link to an anchor):
    // show immediately rather than waiting for a scroll that may never come.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      id={id}
      data-reveal=""
      data-shown={shown ? "true" : "false"}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
