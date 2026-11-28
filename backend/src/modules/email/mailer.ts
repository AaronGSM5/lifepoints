import nodemailer from "nodemailer";

import type { JobPayloads } from "../../jobs/queue.js";

export type SendMail = (mail: JobPayloads["email.send"]) => Promise<void>;

// SMTP ist anbieterneutral: lokal Mailpit, in Produktion ein EU-Anbieter (z. B. Brevo oder Scaleway).
export const createMailer = (smtpUrl: string, from: string): SendMail => {
  const transport = nodemailer.createTransport(smtpUrl);
  return async (mail) => {
    await transport.sendMail({ from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text });
  };
};
