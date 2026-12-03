import type { ServiceIconName } from "../home/service-visuals";

type ServiceIconProps = { name: ServiceIconName };

export default function ServiceIcon({ name }: ServiceIconProps) {
  const shapes = {
    screen: <><rect x="9" y="12" width="46" height="32" rx="5" /><path d="M23 54h18M32 44v10M17 22h15M17 29h9" /><path d="m39 24 7 5-7 5Z" /></>,
    camera: <><path d="m10 23 27-7 6 24-27 7Z" /><path d="m39 21 10-7 5 20-11-2M27 44l3 9h15M45 49v8M12 16l-3-4M23 11V6" /><circle cx="25" cy="31" r="6" /></>,
    study: <><path d="m6 24 26-12 26 12-26 12ZM17 30v14c9 7 21 7 30 0V30M56 25v18" /><path d="M15 53c11-5 23-5 34 0" /></>,
    platform: <><rect x="8" y="10" width="48" height="37" rx="5" /><path d="M8 20h48M23 55h18M32 47v8" /><circle cx="16" cy="15" r="1" /><circle cx="22" cy="15" r="1" /><path d="m24 28-6 6 6 6m16-12 6 6-6 6m-10 1 4-14" /></>,
    care: <><path d="M32 48 14 31C1 17 22 5 32 20 42 5 63 17 50 31Z" /><path d="M8 43v8l15 7h18l15-7v-8M23 40l9 8 9-8" /></>,
    books: <><path d="M31 18C23 12 13 12 6 15v34c8-3 17-2 25 4 8-6 17-7 25-4V15c-7-3-17-3-25 3ZM31 18v35M13 23l11 2M13 31l11 2M13 39l11 2M39 25l10-2M39 33l10-2M39 41l10-2" /></>,
  };
  return <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes[name]}</svg>;
}
