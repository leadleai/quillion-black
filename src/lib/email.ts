import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { devFallback, env } from "./env";
import { opensAt } from "./riddle/content";

/**
 * Email via Resend's REST API. Sender name is always "Quillion Black".
 * In `next dev` without a key, messages are written to .data/outbox and
 * listed at /dev/outbox instead of being sent.
 *
 * A failed email never blocks a payment or a result — it is logged.
 */
type Mail = { to: string; subject: string; html: string; text: string };

export async function sendMail(mail: Mail): Promise<void> {
  if (devFallback.email) {
    const dir = path.join(process.cwd(), ".data", "outbox");
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    writeFileSync(path.join(dir, `${stamp}.json`), JSON.stringify(mail, null, 1));
    console.info(`[dev email] to ${mail.to}: ${mail.subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.email.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `Quillion Black <${env.email.from}>`, ...mail }),
    });
    if (!res.ok) console.error("Resend refused email", res.status, await res.text());
  } catch (e) {
    console.error("Email send failed", e);
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";

/** Dark, quiet layout. No operator details in the body — only a pointer to /contact. */
function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#000;color:#e8e4dc;font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000"><tr><td align="center" style="padding:48px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-size:11px;letter-spacing:6px;color:#8f8a82;padding-bottom:36px">QUILLION&nbsp;BLACK</td></tr>
<tr><td style="font-family:Georgia,'Cormorant Garamond',serif;font-style:italic;font-size:24px;line-height:1.4;padding-bottom:28px">${title}</td></tr>
<tr><td style="font-size:13px;line-height:1.8;color:#e8e4dc">${body}</td></tr>
<tr><td style="padding-top:48px;border-bottom:1px solid #8b0000"></td></tr>
<tr><td style="padding-top:16px;font-size:10px;line-height:1.7;color:#8f8a82">Questions or refunds: see <a href="${env.siteUrl}/contact" style="color:#8f8a82">our Contact page</a>.
Quillion Black is a reasoning challenge for entertainment, not a clinical IQ assessment.</td></tr>
</table></td></tr></table></body></html>`;
}

function row(label: string, value: string) {
  return `<tr><td style="color:#8f8a82;padding:4px 16px 4px 0;font-size:12px">${label}</td><td style="font-size:12px">${value}</td></tr>`;
}

export function receiptEmail(p: {
  to: string;
  name: string;
  item: string;
  amount: string;
  paymentId: string;
  orderId: string;
  paidAt: string;
  extraHtml?: string;
  extraText?: string;
}): Mail {
  const html = layout(
    "Payment received.",
    `<p style="margin:0 0 20px">${esc(p.name)}, this is your receipt.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:24px">
${row("Item", esc(p.item))}${row("Amount", esc(p.amount))}${row("Payment ID", esc(p.paymentId))}${row("Order ID", esc(p.orderId))}${row("Date", esc(fmtDate(p.paidAt)))}
</table>${p.extraHtml ?? ""}`,
  );
  const text = `QUILLION BLACK — Payment received.\n\nItem: ${p.item}\nAmount: ${p.amount}\nPayment ID: ${p.paymentId}\nOrder ID: ${p.orderId}\nDate: ${fmtDate(p.paidAt)}\n\n${p.extraText ?? ""}\nQuestions or refunds: ${env.siteUrl}/contact`;
  return { to: p.to, subject: `Receipt — ${p.item}`, html, text };
}

export function testLinkBlock(link: string, expiresAt: string) {
  return {
    html: `<p style="margin:0 0 12px">Your attempt is waiting. It is 10 questions and 2 minutes, and the clock starts only when you choose.</p>
<p style="margin:0 0 12px"><a href="${link}" style="color:#e8e4dc;letter-spacing:4px;text-decoration:none;border-bottom:1px solid #8b0000">ENTER&nbsp;THE&nbsp;TRIAL</a></p>
<p style="margin:0;color:#8f8a82;font-size:11px">This link is yours alone and works once. Unused, it expires ${esc(fmtDate(expiresAt))}.</p>`,
    text: `Your attempt is waiting (10 questions, 2 minutes; the clock starts when you choose):\n${link}\nUnused, it expires ${fmtDate(expiresAt)}.\n`,
  };
}

function riddleWhen(): { html: string; text: string } {
  const start = opensAt("start");
  return start
    ? { html: `It opens ${esc(fmtDate(start.toISOString()))}. Until then the door below will tell you to wait.`, text: `It opens ${fmtDate(start.toISOString())}.` }
    : { html: "It is open now.", text: "It is open now." };
}

function riddleDoor(link: string) {
  return `<p style="margin:0 0 12px"><a href="${link}" style="color:#e8e4dc;letter-spacing:4px;text-decoration:none;border-bottom:1px solid #8b0000">ENTER&nbsp;THE&nbsp;RIDDLE</a></p>
<p style="margin:0 0 20px;color:#8f8a82;font-size:11px">This link is yours alone. It lets the device you open it on into The Riddle. Do not share it.</p>`;
}

export function registrationEmail(p: { to: string; name: string; participantId: string; link: string }): Mail {
  const when = riddleWhen();
  const html = layout(
    "You have been seen.",
    `<p style="margin:0 0 20px">${esc(p.name)}, your place in The Riddle is sealed.</p>
<p style="margin:0 0 8px;color:#8f8a82;font-size:11px;letter-spacing:3px">PARTICIPANT</p>
<p style="margin:0 0 28px;font-size:26px;letter-spacing:4px;color:#e8e4dc">${esc(p.participantId)}</p>
<p style="margin:0 0 20px">Keep this mark. ${when.html}</p>
${riddleDoor(p.link)}
${opensAt("start") ? `<p style="margin:0;color:#8f8a82">If its date changes, you will be told here first. You may ask for a full refund at any time before it begins.</p>` : ""}`,
  );
  const text = `QUILLION BLACK — You have been seen.\n\n${p.name}, your place in The Riddle is sealed.\nParticipant: ${p.participantId}\n\n${when.text}\nYour way in (yours alone, do not share): ${p.link}\n\n${opensAt("start") ? "You may ask for a full refund at any time before it begins.\n\n" : ""}Questions or refunds: ${env.siteUrl}/contact`;
  return { to: p.to, subject: `Your mark: ${p.participantId}`, html, text };
}

export function riddleEntryEmail(p: { to: string; name: string; participantId: string; link: string }): Mail {
  const when = riddleWhen();
  const html = layout(
    "Your way in.",
    `<p style="margin:0 0 20px">${esc(p.name)}, you asked to enter The Riddle on another device. ${when.html}</p>
${riddleDoor(p.link)}
<p style="margin:0;color:#8f8a82;font-size:11px">Participant ${esc(p.participantId)}. If you did not ask for this, you can ignore it.</p>`,
  );
  const text = `QUILLION BLACK — Your way in.\n\n${when.text}\n${p.link}\n\nParticipant ${p.participantId}. If you did not ask for this, ignore it.`;
  return { to: p.to, subject: "Your way into The Riddle", html, text };
}
