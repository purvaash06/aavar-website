import "server-only";
import { Resend } from "resend";
import { brand, commerce } from "@/lib/brand";
import { inr } from "@/lib/currency";
import type { Order } from "@/lib/types";

/**
 * Transactional email.
 *
 * Silently skipped when RESEND_API_KEY is absent, and never allowed to fail an
 * order: a confirmation that didn't send is an annoyance, a checkout that 500s
 * because of it is a lost sale. Every call site awaits this without a try, so
 * every path in here resolves.
 */

let client: Resend | null | undefined;

function resend(): Resend | null {
  if (client !== undefined) return client;
  const key = process.env.RESEND_API_KEY;
  client = key ? new Resend(key) : null;
  return client;
}

const FROM = process.env.RESEND_FROM ?? `AAVAR <orders@${new URL(brand.url).hostname}>`;

/* Inline styles only — Gmail strips <style> blocks. Dark ground to match the
 * brand, with a bone card, because a white transactional email from a black
 * site reads as a phishing attempt. */
const wrap = (inner: string) => `
<div style="background:#08080a;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#ede8de;color:#08080a">
    <div style="padding:28px 32px;border-bottom:1px solid #d6d0c2">
      <div style="font-size:13px;letter-spacing:.42em;font-weight:700">AAVAR</div>
      <div style="font-size:9px;letter-spacing:.28em;color:#6b675c;margin-top:7px">${brand.tagline}</div>
    </div>
    ${inner}
    <div style="padding:22px 32px;border-top:1px solid #d6d0c2;font-size:11px;color:#6b675c;line-height:1.8">
      Questions? WhatsApp us on ${brand.whatsappDisplay} or reply to this email.<br>
      ${brand.legalName} · ${brand.address}
    </div>
  </div>
</div>`;

const linesTable = (order: Order) =>
  order.lines
    .map(
      (l) => `
    <tr>
      <td style="padding:9px 0;font-size:13px">
        <strong style="letter-spacing:.06em">${l.name}</strong>
        <span style="color:#6b675c"> · ${l.size}${l.quantity > 1 ? ` · ×${l.quantity}` : ""}</span>
      </td>
      <td style="padding:9px 0;text-align:right;font-size:13px;font-variant-numeric:tabular-nums">${inr(l.lineTotal)}</td>
    </tr>`,
    )
    .join("");

const money = (label: string, value: string, bold = false) => `
  <tr>
    <td style="padding:5px 0;font-size:${bold ? "14px" : "12px"};${bold ? "font-weight:700;" : "color:#6b675c;"}">${label}</td>
    <td style="padding:5px 0;text-align:right;font-size:${bold ? "14px" : "12px"};font-variant-numeric:tabular-nums;${bold ? "font-weight:700;" : "color:#6b675c;"}">${value}</td>
  </tr>`;

/** Sent once the payment is confirmed by the webhook — never before. */
export async function sendOrderConfirmation(order: Order): Promise<void> {
  const to = order.customer.email;
  const mailer = resend();
  if (!mailer || !to) return;

  const cod = order.paymentMode === "cod";

  const body = wrap(`
    <div style="padding:30px 32px">
      <div style="font-size:10px;letter-spacing:.28em;color:#6b675c">ORDER CONFIRMED</div>
      <div style="font-size:30px;font-weight:800;letter-spacing:-.02em;margin:10px 0 4px">${order.token}</div>
      <p style="font-size:14px;line-height:1.7;color:#3a3830;margin:16px 0 0">
        ${order.customer.name.split(" ")[0]} — you're in. This is DROP 001 — ORIGIN, and your pieces are
        allocated. We dispatch in ${commerce.dispatchDays} and you'll get a tracking link the moment they leave.
      </p>

      <table style="width:100%;border-collapse:collapse;margin:26px 0 0">
        ${linesTable(order)}
      </table>

      <table style="width:100%;border-collapse:collapse;margin:14px 0 0;border-top:1px solid #d6d0c2;padding-top:10px">
        ${money("Subtotal", inr(order.subtotal))}
        ${money("Shipping", order.shipping === 0 ? "Free" : inr(order.shipping))}
        ${money("Total", inr(order.total), true)}
        ${
          cod
            ? money("Paid now (advance)", `− ${inr(order.amountDueNow)}`) +
              money("Due to the courier, in cash", inr(order.amountOnDelivery), true)
            : money("Paid online", inr(order.amountDueNow))
        }
      </table>

      ${
        cod
          ? `<div style="margin:22px 0 0;padding:14px 16px;background:#e0d9c8;font-size:12px;line-height:1.7;color:#3a3830">
               <strong>Keep ${inr(order.amountOnDelivery)} in cash ready.</strong> Your ${inr(order.amountDueNow)} advance
               has already been deducted from the total.
             </div>`
          : ""
      }

      <div style="margin:24px 0 0;font-size:12px;line-height:1.8;color:#6b675c">
        <strong style="color:#08080a">Delivering to</strong><br>
        ${order.address.line1}${order.address.line2 ? `, ${order.address.line2}` : ""}<br>
        ${order.address.city}, ${order.address.state} ${order.address.pincode}<br>
        ${order.customer.phone}
      </div>

      <a href="${brand.url}/order/${order.id}"
         style="display:inline-block;margin:26px 0 0;padding:14px 26px;background:#08080a;color:#ede8de;text-decoration:none;font-size:11px;letter-spacing:.24em">
        TRACK THIS ORDER
      </a>
    </div>`);

  try {
    await mailer.emails.send({
      from: FROM,
      to,
      subject: `${order.token} — you're in. DROP 001 / ORIGIN`,
      html: body,
    });
  } catch (error) {
    console.error("[email] confirmation failed", order.token, error);
  }
}

/** Sent when someone joins EARLY ACCESS. */
export async function sendWaitlistWelcome(to: string, name?: string): Promise<void> {
  const mailer = resend();
  if (!mailer) return;

  const body = wrap(`
    <div style="padding:30px 32px">
      <div style="font-size:10px;letter-spacing:.28em;color:#6b675c">EARLY ACCESS</div>
      <div style="font-size:26px;font-weight:800;letter-spacing:-.02em;margin:10px 0 0">YOU'RE ON THE LIST</div>
      <p style="font-size:14px;line-height:1.7;color:#3a3830;margin:16px 0 0">
        ${name ? `${name.split(" ")[0]} — ` : ""}DROP 001 is ORIGIN: ten designs, twenty-four of each.
        Two hundred and forty pieces in total, and then it's gone. You'll get the link before anyone else.
      </p>
      <p style="font-size:13px;line-height:1.7;color:#6b675c;margin:16px 0 0">
        No countdown theatre, no restocks. When the allocation is claimed, it's claimed.
      </p>
      <a href="${brand.url}/story"
         style="display:inline-block;margin:24px 0 0;padding:14px 26px;background:#08080a;color:#ede8de;text-decoration:none;font-size:11px;letter-spacing:.24em">
        WHY AAVAR EXISTS
      </a>
    </div>`);

  try {
    await mailer.emails.send({
      from: FROM,
      to,
      subject: "You're on the list — DROP 001 / ORIGIN",
      html: body,
    });
  } catch (error) {
    console.error("[email] waitlist welcome failed", error);
  }
}
