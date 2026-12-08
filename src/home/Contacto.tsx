"use client";

import { createContext, useContext, useRef, useState, type ReactNode, type FormEvent } from "react";
import { motivos, type Motivo } from "./content";
import { footerContact } from "./footer-content";
import { complexVisit } from "./complejo-content";
import { contactLocations, contactSuccess } from "./contact-content";
import { contactErrors, createContactSchema, type ContactErrors, type SendInquiry } from "./contact-schema";
import Modal from "../components/Modal";
import s from "./contacto.module.css";
import { sendContactInquiry } from "./send-contact-inquiry";

type Consulta = { motivo: Motivo };
const Contexto = createContext({
  seleccion: { motivo: "Consulta general" } as Consulta,
  elegir: (_valor: Consulta) => { void _valor; },
});
const schema = createContactSchema(motivos);

export function ConsultaProvider({ children }: { children: ReactNode }) {
  const [seleccion, elegir] = useState<Consulta>({ motivo: "Consulta general" });
  return <Contexto.Provider value={{ seleccion, elegir }}>{children}</Contexto.Provider>;
}

export function Consultar({ children, motivo, className, current }: Consulta & { children: ReactNode; className?: string; current?: boolean }) {
  const { elegir } = useContext(Contexto);
  return <a href="#contacto" className={className} aria-current={current ? "location" : undefined} onClick={() => elegir({ motivo })}>{children}</a>;
}

export function Contacto({ sendInquiry = sendContactInquiry }: { sendInquiry?: SendInquiry } = {}) {
  const { seleccion, elegir } = useContext(Contexto);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const attempted = useRef(false);
  const busy = useRef(false);

  function validate(form: HTMLFormElement) {
    const result = schema.safeParse(Object.fromEntries(new FormData(form)));
    setErrors(result.success ? {} : contactErrors(result.error.issues));
    return result;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    attempted.current = true;
    setStatus("");
    const result = validate(form);
    if (!result.success) {
      const field = result.error.issues[0]?.path[0];
      const name = field === "contacto" ? "correo" : String(field);
      form.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
      return;
    }
    busy.current = true;
    setSending(true);
    try {
      const response = await sendInquiry(result.data, String(new FormData(form).get("website") ?? ""));
      if (!response.sent) {
        setStatus(response.message || "No se pudo enviar tu consulta. Inténtalo de nuevo o contáctanos directamente.");
        return;
      }
      setSent(true);
      form.reset();
      elegir({ motivo: "Consulta general" });
      attempted.current = false;
      setErrors({});
    } catch {
      setStatus("No se pudo enviar tu consulta. Inténtalo de nuevo o contáctanos directamente.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <section id="contacto" className={s.section} aria-labelledby="contact-title">
      <div className={s.layout}>
        <div className={s.intro}>
          <p className={s.eyebrow}>Estamos para acompañarte</p>
          <h2 id="contact-title">Contáctanos</h2>
          <p>Cuéntanos qué necesitas. Déjanos tu correo o tu teléfono para poder responderte.</p>
          <div className={s.direct}>
            <h3>¿Prefieres hablar directamente?</h3>
            <a className={s.whatsapp} href={"https://wa.me/" + footerContact.telephone.replace("+", "")} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-4.9a8.5 8.5 0 1 1 16.4-3.6Z" /><path d="m8 7 2 2-1 2 3 3 2-1 2 2c-3 4-12-5-8-8Z" /></svg>
              <span>Escríbenos por WhatsApp<strong>{footerContact.phone}</strong></span><span aria-hidden="true">↗</span>
            </a>
            <a className={s.directLink} href={"tel:" + footerContact.telephone}>Llamar a Cyber <strong>{footerContact.phone}</strong></a>
            <a className={s.directLink} href={"tel:" + complexVisit.phone}>Piscina y complejo <strong>{complexVisit.phoneLabel}</strong></a>
            <a className={s.email} href={"mailto:" + footerContact.email}>{footerContact.email}</a>
          </div>
        </div>
        <form className={s.form} onSubmit={submit} noValidate aria-busy={sending} onChange={(event) => { if (attempted.current) validate(event.currentTarget); if (status) setStatus(""); }}>
          <div className={s.botField} aria-hidden="true"><label htmlFor="consulta-website">Sitio web<input id="consulta-website" name="website" type="text" autoComplete="off" tabIndex={-1} /></label></div>
          <label className={s.wide} htmlFor="consulta-nombre">Tu nombre <span aria-hidden="true">*</span>
            <input id="consulta-nombre" name="nombre" autoComplete="name" maxLength={100} required aria-invalid={Boolean(errors.nombre)} aria-describedby={errors.nombre ? "error-nombre" : undefined} />
            {errors.nombre && <span id="error-nombre" className={s.error}>{errors.nombre}</span>}
          </label>
          <fieldset className={s.contactFields} aria-describedby={"contact-help" + (errors.contacto ? " error-contacto" : "")}>
            <legend>¿Dónde podemos responderte? <span aria-hidden="true">*</span></legend>
            <p id="contact-help" className={s.help}>Completa al menos uno: correo o teléfono. Puedes indicar ambos.</p>
            <div className={s.contactOptions}>
              <label htmlFor="consulta-correo">Correo electrónico
                <input id="consulta-correo" name="correo" type="email" autoComplete="email" maxLength={254} aria-invalid={Boolean(errors.correo || errors.contacto)} aria-describedby={errors.correo ? "error-correo" : errors.contacto ? "error-contacto" : "contact-help"} />
                {errors.correo && <span id="error-correo" className={s.error}>{errors.correo}</span>}
              </label>
              <label htmlFor="consulta-telefono">Número de teléfono
                <input id="consulta-telefono" name="telefono" type="tel" autoComplete="tel" inputMode="tel" maxLength={30} aria-invalid={Boolean(errors.telefono || errors.contacto)} aria-describedby={errors.telefono ? "error-telefono" : errors.contacto ? "error-contacto" : "contact-help"} />
                {errors.telefono && <span id="error-telefono" className={s.error}>{errors.telefono}</span>}
              </label>
            </div>
            {errors.contacto && <p id="error-contacto" className={s.error}>{errors.contacto}</p>}
          </fieldset>
          <label className={s.wide} htmlFor="consulta-motivo">Motivo <span aria-hidden="true">*</span>
            <select id="consulta-motivo" name="motivo" required value={seleccion.motivo} onChange={(event) => elegir({ motivo: event.target.value as Motivo })} aria-invalid={Boolean(errors.motivo)} aria-describedby={errors.motivo ? "error-motivo" : undefined}>
              {motivos.map((motivo) => <option key={motivo}>{motivo}</option>)}
            </select>
            {errors.motivo && <span id="error-motivo" className={s.error}>{errors.motivo}</span>}
          </label>
          <label className={s.wide} htmlFor="consulta-mensaje">Mensaje <span aria-hidden="true">*</span>
            <textarea id="consulta-mensaje" name="mensaje" rows={5} minLength={10} maxLength={3000} required aria-invalid={Boolean(errors.mensaje)} aria-describedby={errors.mensaje ? "error-mensaje" : "message-help"} />
            {errors.mensaje ? <span id="error-mensaje" className={s.error}>{errors.mensaje}</span> : <span id="message-help" className={s.help}>Entre 10 y 3000 caracteres.</span>}
          </label>
          <button className={s.submit} type="submit" disabled={sending}>{sending ? "Enviando…" : "Enviar"}<span aria-hidden="true">↗</span></button>
          <output className={s.status} aria-live="polite">{status}</output>
        </form>
      </div>
      <div className={s.locations}>
        <h3>También te atendemos presencialmente</h3>
        <div>{contactLocations.map((location) => <article key={location.name}><h4>{location.name}</h4><address>{location.address}</address></article>)}</div>
      </div>
      {sent && <Modal id="consulta-enviada" title={contactSuccess.title} eyebrow="Gracias por contactarnos" onClosed={() => setSent(false)}>
        <div className={s.success}><svg viewBox="0 0 48 48" aria-hidden="true" fill="none"><circle cx="24" cy="24" r="21" /><path d="m14 24 7 7 14-14" /></svg><p>{contactSuccess.message}</p></div>
      </Modal>}
    </section>
  );
}
