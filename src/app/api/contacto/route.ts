import { createContactSchema } from "../../../home/contact-schema";
import { motivos } from "../../../home/content";
import { sendContactEmail } from "../../../home/contact-email";
import { createContactRateLimit, readContactRequest } from "../../../lib/contact-request";

export const runtime = "nodejs";
export const maxDuration = 30;
const schema = createContactSchema(motivos);
const limit = createContactRateLimit();
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json({ sent: false, message: "Solicitud no permitida." }, { status: 403, headers });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return Response.json({ sent: false, message: "Formato de solicitud no válido." }, { status: 415, headers });
  }
  const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 128) || "unknown";
  const retry = limit(client);
  if (retry) return Response.json({ sent: false, message: "Has enviado varias consultas. Espera unos minutos antes de volver a intentarlo." }, {
    status: 429, headers: { ...headers, "Retry-After": String(retry) },
  });
  let data: unknown;
  try { data = await readContactRequest(request); }
  catch (error) {
    return Response.json({ sent: false, message: "No se pudo leer la consulta." }, { status: error instanceof RangeError ? 413 : 400, headers });
  }
  if (data && typeof data === "object" && "website" in data && data.website) {
    return Response.json({ sent: false, message: "Solicitud no válida." }, { status: 400, headers });
  }
  const validation = schema.safeParse(data);
  if (!validation.success) return Response.json({ sent: false, message: "Revisa tus datos: indica tu nombre, motivo, mensaje y al menos un correo o teléfono válido." }, { status: 422, headers });
  try {
    const result = await sendContactEmail(validation.data);
    if (!result.configured) return Response.json({ sent: false, message: "El envío está temporalmente fuera de servicio. Puedes contactarnos por WhatsApp, teléfono o correo." }, { status: 503, headers });
    if (!result.sent) throw new Error("SMTP recipient not accepted");
    return Response.json({ sent: true }, { headers });
  } catch {
    // Never include credentials, message contents or raw SMTP errors in responses.
    return Response.json({ sent: false, message: "No se pudo enviar tu consulta. Inténtalo de nuevo o contáctanos directamente." }, { status: 502, headers });
  }
}
