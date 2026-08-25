import { ImageResponse } from "next/og";
import { brand, drop } from "@/lib/brand";

export const alt = `${brand.name} — ${drop.code} / ${drop.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The share card.
 *
 * This is the single most-seen AAVAR asset during launch week — every WhatsApp
 * forward, every Instagram link sticker, every creator's story renders this
 * before anyone reaches the site. It is built from the mark rather than from
 * product photography so it stays correct while the real shots are still being
 * taken.
 *
 * Satori (which powers ImageResponse) supports a subset of CSS: no CSS
 * variables, no shorthand `background`, every flex container needs an explicit
 * `display: flex`. Hence the verbose inline styles.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08080a",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        {/* The mark, bled off the right edge as a watermark. */}
        <div style={{ display: "flex", position: "absolute", right: -120, top: -60, opacity: 0.07 }}>
          <svg width="720" height="806" viewBox="0 0 100 112" fill="none">
            <circle cx="50" cy="60" r="21" stroke="#ede8de" strokeWidth="2.8" />
            <path d="M7 105L50 6L93 105" stroke="#ede8de" strokeWidth="4.6" />
          </svg>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="54" height="60" viewBox="0 0 100 112" fill="none">
            <path d="M50 12V96" stroke="#ede8de" strokeWidth="1.6" opacity="0.55" />
            <circle cx="50" cy="60" r="21" stroke="#ede8de" strokeWidth="2.8" />
            <path d="M7 105L50 6L93 105" stroke="#ede8de" strokeWidth="4.6" />
            <path
              d="M50 45C50.8 54.5 55.5 59.2 65 60C55.5 60.8 50.8 65.5 50 75C49.2 65.5 44.5 60.8 35 60C44.5 59.2 49.2 54.5 50 45Z"
              fill="#c8a44d"
            />
            <circle cx="50" cy="96" r="3.6" fill="#ede8de" />
          </svg>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 16,
              color: "#ede8de",
              fontWeight: 700,
            }}
          >
            AAVAR
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 21, letterSpacing: 8, color: "#c8a44d" }}>
            {drop.code} — {drop.name}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 116,
              fontWeight: 800,
              color: "#ede8de",
              letterSpacing: -3,
              lineHeight: 1,
              marginTop: 22,
            }}
          >
            BECOMING
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 116,
              fontWeight: 800,
              color: "#7e7a6e",
              letterSpacing: -3,
              lineHeight: 1,
            }}
          >
            SOMETHING
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "1px solid #1e1e25",
            paddingTop: 26,
          }}
        >
          <div style={{ display: "flex", fontSize: 20, color: "#7e7a6e", letterSpacing: 3 }}>
            {drop.designs} DESIGNS · {drop.unitsPerDesign} OF EACH
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#7e7a6e", letterSpacing: 3 }}>
            {new URL(brand.url).hostname.toUpperCase()}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
