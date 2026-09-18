import type { Request, Response } from "express";
import { emailCreateSchema, emailUpdateSchema } from "../../schemas/email.js";
import { createEmail, deleteEmail, getEmail, listEmails, updateEmail } from "../services/email.service.js";

function validationError(res: Response, error: unknown) { return res.status(400).json({ message: "Dados inválidos.", error }); }
export async function create(req: Request, res: Response) {
  const parsed = emailCreateSchema.safeParse(req.body); if (!parsed.success) return validationError(res, parsed.error.flatten());
  try { return res.status(201).json(await createEmail(parsed.data)); } catch (error) { return res.status(400).json({ message: error instanceof Error ? error.message : "Não foi possível criar o e-mail." }); }
}
export async function list(_req: Request, res: Response) { return res.json(await listEmails()); }
export async function get(req: Request, res: Response) { const email = await getEmail(String(req.params.id)); return email ? res.json(email) : res.status(404).json({ message: "E-mail não encontrado." }); }
export async function update(req: Request, res: Response) {
  const parsed = emailUpdateSchema.safeParse(req.body); if (!parsed.success) return validationError(res, parsed.error.flatten());
  try { const email = await updateEmail(String(req.params.id), parsed.data); return email ? res.json(email) : res.status(404).json({ message: "E-mail não encontrado." }); } catch (error) { return res.status(400).json({ message: error instanceof Error ? error.message : "Não foi possível atualizar o e-mail." }); }
}
export async function remove(req: Request, res: Response) {
  try { const email = await deleteEmail(String(req.params.id)); return email ? res.status(204).send() : res.status(404).json({ message: "E-mail não encontrado." }); } catch (error) { return res.status(400).json({ message: error instanceof Error ? error.message : "Não foi possível remover o e-mail." }); }
}
