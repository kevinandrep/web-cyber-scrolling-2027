"use client";

import Image from "next/image";
import Modal from "../components/Modal";
import WhatsAppLink from "../components/WhatsAppLink";
import { workshopDetails, type Workshop } from "./workshop-details";
import s from "./workshop-modal.module.css";

export default function WorkshopModal({ workshop, onClosed }: { workshop: Workshop; onClosed: () => void }) {
  const details = workshopDetails[workshop.foto];

  return (
    <Modal id="taller-vacacional" title={"Taller de " + workshop.nombre} subtitle="Descubre, aprende y disfruta tus vacaciones en Cyber." eyebrow="Ciclo vacacional" onClosed={onClosed}>
      <div className={s.layout}>
        <div className={s.photo}>
          <Image src={"/talleres/" + workshop.foto + ".webp"} alt={"Taller de " + workshop.nombre + " en Cyber"} fill sizes="(max-width: 650px) 90vw, 340px" />
        </div>
        <section className={s.content} aria-labelledby="taller-aprendizajes">
          <p>{details.introduction}</p>
          <h3 id="taller-aprendizajes">¿Qué trabajamos en el taller?</h3>
          <ul>{details.activities.map((activity) => <li key={activity}>{activity}</li>)}</ul>
        </section>
      </div>
      <section className={s.reservation} aria-labelledby="taller-reserva">
        <div>
          <h3 id="taller-reserva">Dale espacio a su talento estas vacaciones.</h3>
          <p>Este taller se ofrecerá en el ciclo vacacional. Escríbenos para consultar edades, horarios, disponibilidad y cómo reservar una vacante.</p>
        </div>
        <WhatsAppLink className={s.whatsapp} message={"Hola, me interesa el taller de " + workshop.nombre + " del ciclo vacacional. Quisiera conocer los horarios y cómo reservar una vacante."}>
          Consultar y reservar por WhatsApp <span aria-hidden="true">↗</span>
        </WhatsAppLink>
        <p className={s.note}>La reserva se coordina con nuestro equipo por WhatsApp al 986 875 500, según disponibilidad.</p>
      </section>
    </Modal>
  );
}
