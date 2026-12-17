import type { Metadata } from "next";
import type { ReactNode } from "react";
import DesktopCompanion from "../companion/DesktopCompanion";
import MobileScrollHint from "../components/MobileScrollHint";
import FirstVisitLoading from "../components/FirstVisitLoading";
import { firstVisitBootstrap } from "../components/first-visit-loading";
import { buildSiteMetadata } from "../lib/site-metadata";
import SchoolStructuredData from "../components/SchoolStructuredData";
import styles from "./site.module.css";

export const metadata: Metadata = buildSiteMetadata(process.env);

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
        <script dangerouslySetInnerHTML={{ __html: firstVisitBootstrap }} />
      </head>
      <body className={styles.body}>
        <SchoolStructuredData />
        <FirstVisitLoading />
        <div data-site-content>{children}<DesktopCompanion /><MobileScrollHint /></div>
      </body>
    </html>
  );
}
