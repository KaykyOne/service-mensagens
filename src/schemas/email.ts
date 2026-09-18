import * as z from "zod";

const dateInput = z.coerce.date();

export const emailTemplateCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1),
  text: z.string().min(1).optional(),
});

export const emailTemplateUpdateSchema = emailTemplateCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Informe ao menos um campo para atualizar.",
);

const emailBaseSchema = z.object({
  to: z.string().trim().email(),
  subject: z.string().trim().min(1).max(200).optional(),
  html: z.string().min(1).optional(),
  text: z.string().min(1).optional(),
  templateId: z.string().cuid().optional(),
  variables: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  forAt: dateInput.optional(),
});

export const emailCreateSchema = emailBaseSchema.refine(
  (value) => value.templateId || (value.subject && value.html),
  "Informe templateId ou subject e html.",
);

export const emailUpdateSchema = emailBaseSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Informe ao menos um campo para atualizar.",
);

export type EmailCreateInput = z.infer<typeof emailCreateSchema>;
