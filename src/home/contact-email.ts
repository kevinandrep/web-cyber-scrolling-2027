import nodemailer from "nodemailer";
import { z } from "zod";
import type { ContactInquiry } from "./contact-schema";

const configuration = z.object({
  user: z.email(),
  password: z.string().min(1),
  to: z.email(),
});

export function contactEmailConfiguration(environment: NodeJS.ProcessEnv = process.env) {
  return configuration.safeParse({
    user: environment.SMTP_USER?.trim(),
    password: environment.SMTP_APP_PASSWORD?.replace(/\s/g, ""),
    to: environment.CONTACT_TO?.trim() || "kevin.pizarro@corporacioncyber.edu.pe",
  });
}

export function contactEmailMessage(inquiry: ContactInquiry, user: string, to: string) {
  return {
    from: { name: "Formulario web Corporación Cyber", address: user },
    to,
    ...(inquiry.correo ? { replyTo: inquiry.correo } : {}),
    subject: `Consulta web Cyber: ${inquiry.motivo}`,
    text: [
      "Nueva consulta desde la web de Corporación Cyber",
      "",
      `Nombre: ${inquiry.nombre}`,
      `Correo: ${inquiry.correo || "No indicado"}`,
      `Teléfono: ${inquiry.telefono || "No indicado"}`,
      `Motivo: ${inquiry.motivo}`,
      "",
      "Mensaje:",
      inquiry.mensaje,
    ].join("\n"),
  };
}

export async function sendContactEmail(inquiry: ContactInquiry) {
  const result = contactEmailConfiguration();
  if (!result.success) return { sent: false, configured: false };
  const { user, password, to } = result.data;
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const delivery = await transport.sendMail(contactEmailMessage(inquiry, user, to));
  return { sent: delivery.accepted.length > 0 && delivery.rejected.length === 0, configured: true };
}
