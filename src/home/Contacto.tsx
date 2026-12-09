import WhatsAppLink from "../components/WhatsAppLink";
import { footerContact } from "./footer-content";
import s from "./contacto.module.css";

export function Contacto() {
  return (
    <section id="contacto" className={s.section} aria-labelledby="contact-title">
      <div className={s.layout}>
        <div className={s.intro}>
          <p className={s.eyebrow}>Estamos para acompañarte</p>
          <h2 id="contact-title">Conversemos.</h2>
          <p>¿Quieres conocer más sobre Cyber? Escríbenos para consultar sobre admisiones, nuestros niveles educativos y talleres.</p>
        </div>
        <div className={s.card}>
          <svg className={s.icon} viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-4.9a8.5 8.5 0 1 1 16.4-3.6Z" />
            <path d="m8 7 2 2-1 2 3 3 2-1 2 2c-3 4-12-5-8-8Z" />
          </svg>
          <p className={s.label}>Atención por WhatsApp</p>
          <p className={s.number}>{footerContact.phone}</p>
          <p className={s.description}>Cuéntanos en qué podemos ayudarte. Nuestro equipo te orientará para dar el siguiente paso.</p>
          <WhatsAppLink className={s.whatsapp}>
            Escríbenos por WhatsApp <span aria-hidden="true">↗</span>
          </WhatsAppLink>
          <p className={s.hint}>Se abrirá WhatsApp para que escribas y envíes tu consulta.</p>
        </div>
      </div>
    </section>
  );
}
