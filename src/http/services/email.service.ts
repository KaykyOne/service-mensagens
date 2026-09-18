import { prismaManager } from "../../../prisma/prisma.js";
import { sendEmail } from "../../infra/email/email-sender.js";
import type { EmailCreateInput } from "../../schemas/email.js";

type TemplateContent = { subject: string; html: string; text?: string | null };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[character] as string));
}

function render(content: TemplateContent, variables: Record<string, string | number | boolean> = {}): TemplateContent {
  const replace = (value: string, html: boolean) => value.replace(/{{\s*([\w.-]+)\s*}}/g, (_match, key) => {
    const replacement = variables[key];
    if (replacement === undefined || replacement === null) return "";
    const stringValue = String(replacement);
    return html ? escapeHtml(stringValue) : stringValue;
  });

  return {
    subject: replace(content.subject, false),
    html: replace(content.html, true),
    text: content.text ? replace(content.text, false) : null,
  };
}

async function resolveContent(input: EmailCreateInput): Promise<TemplateContent> {
  if (input.templateId) {
    const template = await prismaManager.emailTemplate.findUnique({ where: { id: input.templateId } });
    if (!template) throw new Error("Template de e-mail não encontrado.");
    return render(template, input.variables);
  }

  return render({ subject: input.subject!, html: input.html!, text: input.text }, input.variables);
}

export async function createEmail(input: EmailCreateInput) {
  const content = await resolveContent(input);
  const isScheduled = !!input.forAt && input.forAt > new Date();

  return prismaManager.emailMessage.create({
    data: {
      to: input.to,
      ...content,
      templateId: input.templateId,
      variables: input.variables ? JSON.stringify(input.variables) : null,
      forAt: input.forAt || new Date(),
      status: isScheduled ? "SCHEDULED" : "PENDING",
    },
  });
}

export async function listEmails() {
  return prismaManager.emailMessage.findMany({ orderBy: { createdAt: "desc" }, include: { template: true } });
}

export async function getEmail(id: string) {
  return prismaManager.emailMessage.findUnique({ where: { id }, include: { template: true } });
}

export async function updateEmail(id: string, input: Partial<EmailCreateInput>) {
  const current = await prismaManager.emailMessage.findUnique({ where: { id } });
  if (!current) return null;
  if (current.status === "SENT") throw new Error("E-mails já enviados não podem ser alterados.");

  const variables = input.variables ?? (current.variables ? JSON.parse(current.variables) : undefined);
  const content = await resolveContent({
    to: input.to || current.to,
    subject: input.subject || current.subject,
    html: input.html || current.html,
    text: input.text === undefined ? current.text || undefined : input.text,
    templateId: input.templateId,
    variables,
    forAt: input.forAt || current.forAt,
  });
  const forAt = input.forAt || current.forAt;

  return prismaManager.emailMessage.update({
    where: { id },
    data: {
      to: input.to || current.to,
      ...content,
      templateId: input.templateId === undefined ? current.templateId : input.templateId,
      variables: variables ? JSON.stringify(variables) : null,
      forAt,
      status: forAt > new Date() ? "SCHEDULED" : "PENDING",
      error: null,
    },
  });
}

export async function deleteEmail(id: string) {
  const current = await prismaManager.emailMessage.findUnique({ where: { id } });
  if (!current) return null;
  if (current.status === "SENT") throw new Error("E-mails já enviados não podem ser removidos.");
  await prismaManager.emailMessage.delete({ where: { id } });
  return current;
}

let processing = false;

export async function processEmailQueue() {
  if (processing) return;
  processing = true;
  try {
    const emails = await prismaManager.emailMessage.findMany({
      where: { OR: [{ status: "PENDING" }, { status: "SCHEDULED", forAt: { lte: new Date() } }] },
      orderBy: { forAt: "asc" },
      take: 10,
    });

    for (const email of emails) {
      try {
        const result = await sendEmail(email);
        await prismaManager.emailMessage.update({
          where: { id: email.id },
          data: { status: "SENT", providerMessageId: result.id, error: null },
        });
      } catch (error) {
        await prismaManager.emailMessage.update({
          where: { id: email.id },
          data: { status: "FAILED", error: error instanceof Error ? error.message : "Erro desconhecido ao enviar e-mail." },
        });
      }
    }
  } finally {
    processing = false;
  }
}

setInterval(() => void processEmailQueue(), 10_000);
