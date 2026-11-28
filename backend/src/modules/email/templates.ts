// Einfache, rein funktionale E-Mail-Vorlagen (de/en). Versand übernimmt der worker (Job email.send).
export type Mail = { readonly subject: string; readonly html: string; readonly text: string };
type Lang = "de" | "en";

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const layout = (title: string, body: string, cta: { label: string; url: string }): string => `<!doctype html>
<html><body style="margin:0;padding:32px 16px;background:#0b1326;font-family:Inter,Arial,sans-serif;color:#dae2fd">
<table role="presentation" style="max-width:480px;margin:0 auto;background:#131b2e;border-radius:16px;padding:32px">
<tr><td>
<h1 style="margin:0 0 16px;font-size:22px;color:#ffffff">${escapeHtml(title)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.5">${body}</p>
<a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#55e0ac;color:#0b1326;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px">${escapeHtml(cta.label)}</a>
<p style="margin:24px 0 0;font-size:12px;color:#8c95ad;word-break:break-all">${escapeHtml(cta.url)}</p>
</td></tr></table></body></html>`;

const lang = (l: string | undefined): Lang => (l === "en" ? "en" : "de");

export const verificationMail = (name: string, url: string, language?: string): Mail => {
  const t = {
    de: {
      subject: "Bestätige deine E-Mail-Adresse",
      hello: `Hi ${name}, bestätige kurz deine E-Mail-Adresse, dann kann es losgehen.`,
      cta: "E-Mail bestätigen"
    },
    en: {
      subject: "Confirm your email address",
      hello: `Hi ${name}, please confirm your email address to get started.`,
      cta: "Confirm email"
    }
  }[lang(language)];
  return {
    subject: t.subject,
    html: layout(t.subject, escapeHtml(t.hello), { label: t.cta, url }),
    text: `${t.hello}\n\n${url}`
  };
};

export const resetPasswordMail = (name: string, url: string, language?: string): Mail => {
  const t = {
    de: {
      subject: "Passwort zurücksetzen",
      hello: `Hi ${name}, über diesen Link setzt du dein Passwort zurück. Wenn du das nicht angefordert hast, ignoriere diese E-Mail.`,
      cta: "Neues Passwort festlegen"
    },
    en: {
      subject: "Reset your password",
      hello: `Hi ${name}, use this link to reset your password. If you didn't request this, you can ignore this email.`,
      cta: "Set new password"
    }
  }[lang(language)];
  return {
    subject: t.subject,
    html: layout(t.subject, escapeHtml(t.hello), { label: t.cta, url }),
    text: `${t.hello}\n\n${url}`
  };
};
