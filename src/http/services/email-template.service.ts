import { prismaManager } from "../../../prisma/prisma.js";
import type { z } from "zod";
import type { emailTemplateCreateSchema, emailTemplateUpdateSchema } from "../../schemas/email.js";

type CreateTemplate = z.infer<typeof emailTemplateCreateSchema>;
type UpdateTemplate = z.infer<typeof emailTemplateUpdateSchema>;

export function createEmailTemplate(input: CreateTemplate) {
  return prismaManager.emailTemplate.create({ data: input });
}

export function listEmailTemplates() {
  return prismaManager.emailTemplate.findMany({ orderBy: { createdAt: "desc" } });
}

export function getEmailTemplate(id: string) {
  return prismaManager.emailTemplate.findUnique({ where: { id } });
}

export function updateEmailTemplate(id: string, input: UpdateTemplate) {
  return prismaManager.emailTemplate.update({ where: { id }, data: input });
}

export function deleteEmailTemplate(id: string) {
  return prismaManager.emailTemplate.delete({ where: { id } });
}
