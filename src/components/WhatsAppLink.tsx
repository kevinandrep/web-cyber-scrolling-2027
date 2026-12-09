import type { ReactNode } from "react";
import { footerContact } from "../home/footer-content";

export default function WhatsAppLink({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <a href={"https://wa.me/" + footerContact.telephone.replace("+", "")} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
