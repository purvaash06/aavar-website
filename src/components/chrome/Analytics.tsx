import Script from "next/script";

/**
 * Meta Pixel and GA4.
 *
 * Both are inert unless their id is configured, so a fresh clone loads no
 * third-party script at all and Lighthouse stays honest during development.
 *
 * The pixel matters more than usual for this launch: the plan's Day 3 runs paid
 * conversion campaigns from 4pm, and Meta needs Purchase events with values
 * flowing before it can optimise for anything. The events themselves are fired
 * from src/lib/track.ts at the points the funnel actually turns.
 *
 * `afterInteractive` on both — neither should compete with the hero for the
 * first paint, and neither is needed before the page is usable.
 */

const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const GA = process.env.NEXT_PUBLIC_GA_ID;

export function Analytics() {
  return (
    <>
      {PIXEL ? (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${PIXEL}');fbq('track','PageView');`}
          </Script>
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${PIXEL}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      ) : null}

      {GA ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('js',new Date());gtag('config','${GA}',{send_page_view:true});`}
          </Script>
        </>
      ) : null}
    </>
  );
}
