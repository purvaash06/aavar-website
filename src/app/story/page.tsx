import type { Metadata } from "next";
import Link from "next/link";
import { AavarMark, AavarWordmark } from "@/components/brand/Logo";
import { Reveal } from "@/components/chrome/Reveal";
import { brand, drop, journey } from "@/lib/brand";

export const metadata: Metadata = {
  title: "The story",
  description: `${brand.meaning} ${brand.essence}`,
  alternates: { canonical: "/story" },
};

/**
 * The founder film, in text.
 *
 * The launch plan schedules a founder-led video at 8pm on day three answering
 * three questions: why AAVAR exists, what the tagline means, and why the first
 * collection is called ORIGIN. This page is the permanent home for those
 * answers — the film is the version that travels, this is the version that
 * ranks, and the one someone reads at 2am before spending ₹1,499 on a brand
 * that is three days old.
 */
export default function StoryPage() {
  return (
    <>
      {/* ── Opening ──────────────────────────────────────────────────────── */}
      <header className="veil border-b border-slate">
        <div className="shell pb-20 pt-32 md:pb-28 md:pt-44">
          <Reveal className="flex flex-col items-start">
            <AavarMark size={92} luminous />
            <h1 className="display mt-10 max-w-[14ch]">
              The art of
              <br />
              becoming
            </h1>
          </Reveal>

          <Reveal delay={120}>
            <p className="mt-10 max-w-xl text-lg leading-relaxed text-ash">
              AAVAR means becoming something. The journey. The transformation. The version
              you&rsquo;re meant to become.
            </p>
          </Reveal>
        </div>
      </header>

      {/* ── Why AAVAR exists ─────────────────────────────────────────────── */}
      <section id="founder" className="section scroll-mt-24">
        <div className="shell grid gap-12 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-20">
          <Reveal className="md:sticky md:top-28 md:self-start">
            <p className="label text-noor">Why AAVAR exists</p>
          </Reveal>

          <div className="max-w-2xl space-y-7 text-base leading-relaxed text-ash md:text-lg">
            <Reveal>
              <p className="text-bone">
                Most clothing asks you to belong to something. This asks you to leave something.
              </p>
            </Reveal>

            <Reveal delay={60}>
              <p>
                Every person is carrying a version of themselves they inherited rather than chose —
                assembled out of other people&rsquo;s expectations, other people&rsquo;s taste,
                other people&rsquo;s idea of what a life should look like. Most people never notice
                it. The ones who do spend the rest of their lives becoming something else.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <p>
                AAVAR is for that second group. It is dark mythology made wearable: Maya, karma,
                time — the oldest vocabulary we have for describing a person in transformation,
                cut into garments you can actually wear on a Tuesday.
              </p>
            </Reveal>

            <Reveal delay={180}>
              <p>
                Not a uniform for a subculture. Not a logo to signal with. An artefact of a stage
                you are passing through.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── The five stages ──────────────────────────────────────────────── */}
      <section className="border-y border-slate bg-smoke">
        <div className="shell section">
          <Reveal>
            <p className="label text-noor">The journey</p>
            <h2 className="display-sm mt-4 max-w-2xl">Five stages of becoming.</h2>
          </Reveal>

          <ol className="mt-16 space-y-px">
            {journey.map((stage, i) => (
              <Reveal
                key={stage.id}
                as="li"
                id={stage.id}
                delay={i * 50}
                className="scroll-mt-24 border-t border-slate pt-10 md:grid md:grid-cols-[8rem_1fr] md:gap-12"
              >
                <div>
                  <span className="num label text-noor">{stage.index}</span>
                </div>

                <div className="mt-5 max-w-2xl md:mt-0">
                  <h3 className="display-sm">{stage.title}</h3>
                  <p className="mt-4 text-lg text-bone">{stage.line}</p>
                  <p className="mt-5 text-base leading-relaxed text-ash">{stage.body}</p>

                  <Link
                    href={`/drop/001#${stage.id}`}
                    className="label mt-7 inline-block text-ash transition-colors hover:text-noor"
                  >
                    See the {stage.title.toLowerCase()} pieces →
                  </Link>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Why ORIGIN ───────────────────────────────────────────────────── */}
      <section className="section">
        <div className="shell grid gap-12 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-20">
          <Reveal className="md:sticky md:top-28 md:self-start">
            <p className="label text-noor">
              Why {drop.code} is called {drop.name}
            </p>
          </Reveal>

          <div className="max-w-2xl space-y-7 text-base leading-relaxed text-ash md:text-lg">
            <Reveal>
              <p className="text-bone">{drop.premise}</p>
            </Reveal>
            <Reveal delay={60}>
              <p>
                Ten designs, two for each stage. {drop.unitsPerDesign} of each, and then the design
                retires — not as a marketing device, but because a house this young should be
                measured by what people actually want, not by what it guessed.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <p>
                What sells becomes the argument for DROP 002. What doesn&rsquo;t, doesn&rsquo;t come
                back. That is a slower way to build a label and a much more honest one.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── The mark ─────────────────────────────────────────────────────── */}
      <section className="border-y border-slate bg-smoke">
        <div className="shell section">
          <Reveal>
            <p className="label text-noor">The mark</p>
            <h2 className="display-sm mt-4">Every line means something.</h2>
          </Reveal>

          <div className="mt-14 grid gap-12 md:grid-cols-[auto_1fr] md:items-center md:gap-20">
            <Reveal className="flex justify-center">
              <AavarMark size={220} luminous />
            </Reveal>

            <Reveal delay={100}>
              <dl className="grid gap-px border border-slate bg-slate sm:grid-cols-2">
                {[
                  ["The A", "Ascension. The journey upward. Becoming more."],
                  ["The circle", "Maya. The veil. The world you must see through."],
                  ["The star", "Consciousness. Inner light. The truth within."],
                  ["The dot", "The self. The spark. The starting point."],
                  ["The line", "The path. Alignment between self and the divine."],
                  ["Together", "Balance of shadow and light. Becoming something."],
                ].map(([k, v]) => (
                  <div key={k} className="bg-void p-5">
                    <dt className="label text-bone">{k}</dt>
                    <dd className="mt-3 text-sm leading-relaxed text-ash">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── NOORVANSH ────────────────────────────────────────────────────── */}
      <section id="noorvansh" className="scroll-mt-24">
        <div className="shell section">
          <div className="grid gap-14 md:grid-cols-2 md:items-center md:gap-20">
            <Reveal>
              <p className="label text-noor">What comes next</p>
              <h2 className="display-sm mt-4">{brand.successor.name}</h2>
              <p className="mt-6 text-lg text-bone">{brand.successor.meaning}</p>
              <p className="mt-6 max-w-md text-base leading-relaxed text-ash">
                AAVAR is stage four — the becoming. Stage five is what remains once the becoming is
                done: the light handed forward rather than held. That is a different house with a
                different mark, and it is already being drawn.
              </p>
              <p className="mt-6 max-w-md text-base leading-relaxed text-ash">
                Everything made under AAVAR is building toward it.
              </p>
            </Reveal>

            <Reveal delay={100}>
              <div className="veil flex aspect-[4/3] items-center justify-center border border-slate">
                <div className="flex flex-col items-center gap-5 text-bone">
                  <AavarWordmark size={22} />
                  <span aria-hidden="true" className="text-2xl text-ash">
                    ↓
                  </span>
                  <span
                    className="text-lg text-noor"
                    style={{ letterSpacing: "0.34em", textIndent: "0.34em", fontWeight: 700 }}
                  >
                    NOORVANSH
                  </span>
                  <span className="label-sm text-ash">Lineage of light</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Close ────────────────────────────────────────────────────────── */}
      <section className="border-t border-slate">
        <div className="shell section text-center">
          <Reveal>
            <h2 className="display-sm mx-auto max-w-2xl">
              {drop.code} — {drop.name} is live.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-ash">
              Ten designs. {drop.unitsPerDesign} of each. The artefact of stage one.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/drop/001" className="btn btn-noor">
                Shop the drop
              </Link>
              <Link href="/waitlist" className="btn btn-ghost">
                Get early access
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
