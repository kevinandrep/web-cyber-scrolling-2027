"use client";

import Image from "next/image";
import Modal from "../components/Modal";
import { complexVisit } from "./complejo-content";
import s from "./complex-visit-modal.module.css";

export default function ComplexVisitModal({ onClosed }: { onClosed: () => void }) {
  return (
    <Modal id={complexVisit.id} title={complexVisit.title} subtitle={complexVisit.subtitle} onClosed={onClosed}>
      <div className={s.information}>
        <section className={s.hours} aria-labelledby="horarios-piscina">
          <span className={s.icon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          </span>
          <div>
            <h3 id="horarios-piscina">Horario de la piscina</h3>
            <p className={s.days}>{complexVisit.poolDays}</p>
            <p className={s.time}>{complexVisit.poolHours}</p>
          </div>
        </section>
        <div className={s.availability}>
          <p>{complexVisit.availability}</p>
          <a className={s.call} href={"tel:" + complexVisit.phone}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 3 3 4-2 3c2 3 4 5 7 7l3-2 4 3-2 3C10 21 3 14 3 5l3-2Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Consultar al {complexVisit.phoneLabel}
          </a>
        </div>
      </div>
      <section className={s.location} aria-labelledby="ubicacion-complejo">
        <div className={s.mapHeading}>
          <div>
            <h3 id="ubicacion-complejo">Cómo llegar</h3>
            <p>{complexVisit.address}</p>
          </div>
          <a href={complexVisit.sketch.original} target="_blank" rel="noopener noreferrer">Ampliar croquis <span aria-hidden="true">↗</span></a>
        </div>
        <figure className={s.sketch}>
          <a href={complexVisit.sketch.original} target="_blank" rel="noopener noreferrer" aria-label="Abrir croquis del complejo en tamaño completo">
            <Image src={complexVisit.sketch.image} alt={complexVisit.sketch.alt} width={1536} height={1024} sizes="(max-width: 650px) 95vw, 864px" />
          </a>
          <figcaption>Croquis referencial · No está a escala.</figcaption>
        </figure>
      </section>
    </Modal>
  );
}
