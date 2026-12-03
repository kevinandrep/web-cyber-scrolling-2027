import s from "./section-marker.module.css";

type SectionMarkerProps = {
  title: string;
  subtitle?: string;
  className?: string;
};

export default function SectionMarker({ title, subtitle, className }: SectionMarkerProps) {
  return (
    <div className={[s.anchor, className].filter(Boolean).join(" ")} data-section-marker-anchor>
      <div className={s.marker} data-section-marker>
        <span className={s.accent} aria-hidden="true" />
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
