import type { Metadata } from "next";
import type { ReactNode } from "react";
import CyberCompanion from "../companion/CyberCompanion";
import styles from "./site.module.css";

export const metadata: Metadata = {
  title: "Corporación Educativa Cyber | Vida escolar",
  description:
    "Explora las sedes educativas, los talleres y el Complejo Deportivo Cyber.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('tema-cyber');if(t==='oscuro'||t==='claro')document.documentElement.dataset.tema=t}catch{}",
          }}
        />
      </head>
      <body className={styles.body}>{children}<CyberCompanion /></body>
    </html>
  );
}
