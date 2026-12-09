import type { ReactNode } from "react";
import { footerContact } from "../home/footer-content";

export default function WhatsAppLink({ children, className, message }: { children: ReactNode; className?: string; message?: string }) {
  const url = "https://wa.me/" + footerContact.telephone.replace("+", "");
  return (
    <a href={message ? url + "?text=" + encodeURIComponent(message) : url} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
