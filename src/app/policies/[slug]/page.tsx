import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { policies, getPolicy } from "@/data/policies";
import { brand } from "@/lib/brand";

export function generateStaticParams() {
  return policies.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) return { title: "Not found" };

  return {
    title: policy.title,
    description: policy.summary,
    alternates: { canonical: `/policies/${policy.slug}` },
  };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) notFound();

  return (
    <div className="shell pb-24 pt-32 md:pt-44">
      <div className="grid gap-12 md:grid-cols-[minmax(0,14rem)_1fr] md:gap-16">
        {/* Cross-links, because the pages are read as a set — someone checking
            the returns policy usually wants shipping next. */}
        <nav aria-label="Policies" className="md:sticky md:top-28 md:self-start">
          <p className="label text-noor">Care</p>
          <ul className="mt-5 space-y-3">
            {policies.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/policies/${p.slug}`}
                  aria-current={p.slug === policy.slug ? "page" : undefined}
                  className={`text-sm transition-colors hover:text-bone ${
                    p.slug === policy.slug ? "text-bone" : "text-ash"
                  }`}
                >
                  {p.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contact" className="text-sm text-ash transition-colors hover:text-bone">
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <article className="max-w-2xl">
          <h1 className="display-sm">{policy.title}</h1>
          <p className="mt-5 text-base leading-relaxed text-ash">{policy.summary}</p>

          <div className="mt-12 space-y-11">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="label text-noor">{section.heading}</h2>
                <div className="mt-4 space-y-4">
                  {section.body.map((p, i) => (
                    <p key={i} className="text-sm leading-relaxed text-ash">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-14 border-t border-slate pt-8">
            <p className="text-xs leading-relaxed text-ash">
              Questions about this policy? WhatsApp {brand.whatsappDisplay} or email{" "}
              <a
                href={`mailto:${brand.email}`}
                className="text-bone underline underline-offset-4"
              >
                {brand.email}
              </a>
              .
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}
