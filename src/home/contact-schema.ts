import { z } from "zod";

export function createContactSchema<const Reasons extends readonly [string, ...string[]]>(reasons: Reasons) {
  return z.object({
    nombre: z.string().trim().min(2, "Escribe tu nombre (al menos 2 caracteres).").max(100, "El nombre no debe superar los 100 caracteres."),
    correo: z.string().trim().max(254, "El correo es demasiado largo.").refine((value) => !value || z.email().safeParse(value).success, "Ingresa un correo válido.").default(""),
    telefono: z.string().trim().max(30, "El teléfono es demasiado largo.").refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, "");
      return /^\+?[\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
    }, "Ingresa un teléfono válido de 7 a 15 dígitos.").default(""),
    motivo: z.enum(reasons, { error: "Selecciona un motivo válido." }),
    mensaje: z.string().trim().min(10, "Cuéntanos un poco más (al menos 10 caracteres).").max(3000, "El mensaje no debe superar los 3000 caracteres."),
  }).superRefine((values, context) => {
    if (!values.correo && !values.telefono) context.addIssue({ code: "custom", path: ["contacto"], message: "Ingresa al menos un correo o un número de teléfono para responderte." });
  });
}

export type ContactInquiry = { nombre: string; correo: string; telefono: string; motivo: string; mensaje: string };
export type ContactErrors = Partial<Record<keyof ContactInquiry | "contacto", string>>;
export type SendInquiry = (inquiry: ContactInquiry, website?: string) => Promise<{ sent: boolean; message?: string }>;

export function contactErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]): ContactErrors {
  const errors: ContactErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as keyof ContactErrors;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
