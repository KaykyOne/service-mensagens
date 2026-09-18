import type { EmailProvider, EmailSendResult, EmailToSend } from "./email-provider.js";

const RESEND_SEND_URL = "https://api.resend.com/emails";

// teste

export class ResendEmailProvider implements EmailProvider {
  constructor(private readonly apiKey = process.env.RESEND_API_KEY, private readonly from = process.env.EMAIL_FROM) {}

  async send(message: EmailToSend): Promise<EmailSendResult> {
    if (!this.apiKey || !this.from) {
      throw new Error("RESEND_API_KEY e EMAIL_FROM devem estar configurados para enviar e-mails.");
    }

    const response = await fetch(RESEND_SEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text || undefined,
      }),
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(body.message || body.name || `Resend retornou HTTP ${response.status}.`);
    }

    return { id: body.id };
  }
}
