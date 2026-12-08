import type { ContactInquiry, SendInquiry } from "./contact-schema";

export const sendContactInquiry: SendInquiry = async (inquiry: ContactInquiry, website = "") => {
  const response = await fetch("/api/contacto", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...inquiry, website }),
    signal: AbortSignal.timeout(25000),
  });
  const result = await response.json().catch(() => null);
  return {
    sent: response.ok && result?.sent === true,
    message: !response.ok && typeof result?.message === "string" ? result.message : undefined,
  };
};
