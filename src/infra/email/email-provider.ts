export type EmailToSend = {
  to: string;
  subject: string;
  html: string;
  text?: string | null;
};

export type EmailSendResult = { id: string };

export interface EmailProvider {
  send(message: EmailToSend): Promise<EmailSendResult>;
}
