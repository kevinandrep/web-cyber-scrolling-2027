import Image from "next/image";
import { footerContact, footerNavigation, footerSocials } from "../home/footer-content";
import WhatsAppLink from "./WhatsAppLink";
import s from "./footer.module.css";

function SocialIcon({ name }: { name: typeof footerSocials[number]["icon"] | "github" }) {
  const paths = {
    facebook: "M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.095 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.49 0-1.955.931-1.955 1.887v2.263h3.328l-.532 3.49h-2.796V24C19.612 23.095 24 18.1 24 12.073Z",
    youtube: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.121 2.136c1.872.505 9.377.505 9.377.505s7.505 0 9.376-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z",
    tiktok: "M16.7 0h-4.1v16.4a3.4 3.4 0 1 1-2.9-3.4V8.9a7.5 7.5 0 1 0 7 7.5V7.9a10 10 0 0 0 5.8 1.9V5.7A5.9 5.9 0 0 1 16.7 0Z",
    instagram: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.266.069 1.646.069 4.85s-.011 3.584-.069 4.85c-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.645.069-4.85.069s-3.584-.011-4.85-.069c-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.069-1.644-.069-4.849s.011-3.584.069-4.85C2.38 3.92 3.896 2.38 7.15 2.232 8.416 2.175 8.796 2.163 12 2.163ZM12 0C8.741 0 8.332.014 7.052.072 2.695.272.273 2.69.073 7.052.014 8.332 0 8.741 0 12s.014 3.668.072 4.948c.2 4.358 2.618 6.78 6.98 6.98C8.332 23.986 8.741 24 12 24s3.668-.014 4.948-.072c4.354-.2 6.782-2.618 6.979-6.98C23.986 15.668 24 15.259 24 12s-.014-3.668-.072-4.948C23.728 2.698 21.31.273 16.948.073 15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z",
    github: "M12 .297a12 12 0 0 0-3.793 23.385c.6.111.82-.261.82-.577v-2.234c-3.338.726-4.043-1.416-4.043-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.304-5.467-1.334-5.467-5.931 0-1.31.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23a11.52 11.52 0 0 1 6.006 0c2.291-1.552 3.297-1.23 3.297-1.23.653 1.652.242 2.873.119 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.48 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.216.694.825.576A12.001 12.001 0 0 0 12 .297Z",
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function Footer() {
  return (
    <footer className={s.footer} aria-label="Información institucional y redes sociales">
      <div className={s.main}>
        <div className={s.identity}>
          <a className={s.brand} href="#inicio" aria-label="Corporación Educativa Cyber, volver al inicio">
            <Image src="/hero/corporacioncyber-logo.png" alt="" width={64} height={64} />
            <span>Corporación Educativa<Image className={s.wordmark} src="/institucion/cyber-letra-transparente.webp" alt="Cyber" width={600} height={216} sizes="168px" /></span>
          </a>
          <p className={s.tagline}>Aprendemos, creamos y crecemos juntos.</p>
          <nav className={s.socials} aria-label="Redes sociales de Cyber">
            {footerSocials.map((social) => (
              <a key={social.icon} className={s.social} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name + " de Corporación Cyber (abre en otra pestaña)"}>
                <SocialIcon name={social.icon} /><span>{social.name}</span>
              </a>
            ))}
          </nav>
        </div>
        <nav className={s.navigation} aria-label="Enlaces del pie de página">
          <h2>Explora Cyber</h2>
          <ul>{footerNavigation.map(([name, id]) => <li key={id}><a href={"#" + id}>{name}</a></li>)}</ul>
        </nav>
        <div className={s.contact}>
          <h2>Conversemos</h2>
          <address>
            <p><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg><span>{footerContact.address}</span></p>
            <p><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></svg><a href={"mailto:" + footerContact.email}>{footerContact.email}</a></p>
            <p><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 3 3 4-2 3c2 3 4 5 7 7l3-2 4 3-2 3C10 21 3 14 3 5l3-2Z" /></svg><a href={"tel:" + footerContact.telephone}>{footerContact.phone}</a></p>
          </address>
          <WhatsAppLink className={s.admissions}>Consultar sobre admisiones <span aria-hidden="true">↗</span></WhatsAppLink>
        </div>
      </div>
      <div className={s.bottom}>
        <small>{footerContact.copyright}</small>
        <a className={s.credit} href={footerContact.github} target="_blank" rel="noopener noreferrer" aria-label="Desarrollado por kevinandrep, perfil de GitHub (abre en otra pestaña)">
          <SocialIcon name="github" /><span>Desarrollado por <strong>@{footerContact.developer}</strong></span>
        </a>
        <a href="#inicio" className={s.backToTop}>Volver arriba <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}
