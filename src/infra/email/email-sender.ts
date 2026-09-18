import type { EmailProvider, EmailSendResult, EmailToSend } from "./email-provider.js";
import { ResendEmailProvider } from "./resend-email-provider.js";

let provider: EmailProvider = new ResendEmailProvider();

export function setEmailProvider(nextProvider: EmailProvider) {
  provider = nextProvider;
}

export function sendEmail(message: EmailToSend): Promise<EmailSendResult> {
  return provider.send(message);
}
