import { createMailer } from "./mailer.js";
import { resetPasswordMail, verificationMail } from "./templates.js";

export type { SendMail } from "./mailer.js";
export type { Mail } from "./templates.js";

export default { createMailer, verificationMail, resetPasswordMail };
