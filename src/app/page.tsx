import Image from "next/image";
import Footer from "../components/Footer";
import ServiceIcon from "../components/ServiceIcon";
import { serviceVisuals } from "../home/service-visuals";
import { mobileServiceDetails } from "../home/service-mobile-content";
import type { CSSProperties } from "react";
import SectionMarker from "../components/SectionMarker";
import Complejo from "../home/Complejo";
import Institucion from "../home/Institucion";
import Cabecera from "../home/Cabecera";
import { Contacto } from "../home/Contacto";
import Recorrido from "../home/Recorrido";
import HeroVideo from "../home/HeroVideo";
import Talleres from "../home/Talleres";
import { locales, servicios } from "../home/content";
import s from "./site.module.css";
import r from "../home/recorrido.module.css";

function Letras({ texto }: { texto: string }) {
  return (
    <span aria-label={texto}>
      {texto.split(" ").map((palabra, i) => (
        <span key={i} aria-hidden="true">
          {i > 0 && " "}
          <span className={r.word}>
            {Array.from(palabra, (letra, j) => (
              <span className={r.letter} data-letter key={j}>
                {letra}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export default function Home() {
  return (
    <>
      <a href="#principal" className={s.skip}>
        Saltar al contenido
      </a>
      <Cabecera />
      <main id="principal">
        <Recorrido>
          <section id="inicio" className={r.hero} data-hero>
            <HeroVideo />
            <div className={r.shade} />
            <div className={r.title} data-title>
              <p>Corporación Educativa Cyber · Huancayo</p>
              <h1>
                Formamos{" "}
                <br />
                con <em>amor.</em>
              </h1>
            </div>
            <p className={r.finale} data-final aria-hidden="true">
              Lideres
              <br />
              para el <em>Éxito.</em>
            </p>
            <a className={r.heroAction} href="#sedes">
              Ver las tres sedes
            </a>
          </section>
          <section className={r.campusSection} id="sedes" tabIndex={-1}>
            <a className={s.skip} href="#talleres">
              Saltar el recorrido de sedes
            </a>
            <div data-campus-stage className={r.campusStage}>
              <SectionMarker
                title="Nuestras sedes"
                subtitle="Tres locales para crecer"
              />
              <div data-campus-track className={r.campusTrack}>
                {locales.map((local) => (
                  <article
                    key={local.nombre}
                    data-campus
                    data-robot-context={local.nivel.toLowerCase()}
                    className={r.campusPage}
                  >
                    <div className={r.campusPhoto}>
                      <Image
                        src={local.imagen}
                        alt={"Fachada del local " + local.nombre}
                        fill
                        sizes="100vw"
                      />
                    </div>
                    <div className={r.campusCopy}>
                      <p className={r.campusLevel} data-page-text>
                        <Letras
                          texto={"Educación " + local.nivel.toLowerCase()}
                        />
                      </p>
                      <h3 data-page-text>
                        <Letras texto={"Local " + local.nombre} />
                      </h3>
                      <p className={r.campusDescription} data-page-text>
                        <Letras texto={local.descripcion} />
                      </p>
                      <address className={r.campusAddress} data-page-text>
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
                        <Letras texto={local.direccion} />
                      </address>
                    </div>
                  </article>
                ))}
              </div>
              <Talleres embedded />
            </div>
          </section>
          <section id="servicios" tabIndex={-1} className={r.services}>
            <div data-services-stage className={r.serviceStage}>
              <SectionMarker
                title="Servicios"
                subtitle="Contigo en cada etapa"
              />
              <div className={r.serviceIntro} data-mobile-service-intro>
                <p>Mucho más que aprender.</p>
                <span>
                  Herramientas, cuidado y acompañamiento para la vida escolar.
                </span>
              </div>
              <div className={r.viewport}>
                <div data-wheel className={r.wheel}>
                  {servicios.map(([nombre, descripcion], index) => (
                    <article
                      key={nombre}
                      data-service-card
                      className={r.serviceCard}
                      style={
                        {
                          "--service-accent": serviceVisuals[index].accent,
                        } as CSSProperties
                      }
                    >
                      <div
                        className={r.serviceIcon}
                        data-service-icon
                        aria-hidden="true"
                      >
                        <ServiceIcon name={serviceVisuals[index].icon} />
                      </div>
                      <div className={r.serviceFace}>
                        <Image
                          src={serviceVisuals[index].image}
                          alt={nombre + " en Cyber"}
                          fill
                          sizes="(min-width: 800px) 44vw, 100vw"
                          className={r.servicePhoto}
                        />
                        <div className={r.serviceHeading}>
                          <span className={r.serviceLabel}>
                            {serviceVisuals[index].label}
                          </span>
                          <h3>{nombre}</h3>
                          <p className={r.serviceSummary}>{descripcion}</p>
                        </div>
                        <div className={r.serviceDetails}>
                          <p>{mobileServiceDetails[index].description}</p>
                          <ul>
                            {mobileServiceDetails[index].features.map(
                              (feature) => (
                                <li key={feature}>
                                  <svg
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    aria-hidden="true"
                                  >
                                    <path d="m4 10 4 4 8-8" />
                                  </svg>
                                  <span>{feature}</span>
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                        <span className={r.serviceSignature}>
                          La experiencia Cyber
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
                <div
                  className={r.serviceIconRail}
                  data-service-icon-rail
                  aria-hidden="true"
                >
                  {serviceVisuals.map((visual) => (
                    <div
                      key={visual.icon}
                      className={r.serviceIcon}
                      data-service-peek
                      style={
                        { "--service-accent": visual.accent } as CSSProperties
                      }
                    >
                      <ServiceIcon name={visual.icon} />
                    </div>
                  ))}
                </div>
              </div>
              <a href="#complejo" className={s.skip}>
                Saltar al complejo deportivo
              </a>
            </div>
          </section>
          <Complejo />
          <Institucion />
        </Recorrido>
        <Contacto />
      </main>
      <Footer />
    </>
  );
}
