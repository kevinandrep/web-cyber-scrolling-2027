# Revisión de SEO y seguridad

Fecha: 16 de diciembre de 2026.

## Alcance y resultados iniciales

Se revisaron el código y la web temporal de Vercel, mediante solicitudes HTTP y un navegador móvil con JavaScript activado y desactivado. No se leyeron archivos locales de credenciales ni contenido de rutas sensibles del servidor.

La página publicada respondía con HTTP 200 y tenía un único H1, idioma `es-PE`, texto alternativo en todas las imágenes y enlaces con `href`. El contenido institucional estaba presente en el HTML sin JavaScript. No se encontraron canonical, Open Graph, datos estructurados, `robots.txt` ni `sitemap.xml`. Los dos últimos devolvían HTTP 404.

Las comprobaciones HEAD a `/.env.local` y `/.git/config` devolvieron HTTP 404. Esto comprueba esas rutas concretas; no equivale a una prueba de penetración. La revisión de Git no encontró archivos de entorno privados versionados y `.gitignore` mantiene excluidos credenciales, dependencias y archivos generados.

La auditoría de dependencias de producción inicial detectó 21 avisos: 3 críticos, 4 altos, 13 moderados y 1 bajo. La aplicabilidad depende de las funcionalidades utilizadas. Se actualizaron Next.js y `eslint-config-next` de 16.3.5 a 16.5.2. La auditoría posterior de producción informó cero avisos conocidos.

## Cambios incorporados

- Título y descripción orientados a Cyber, Huancayo y educación inicial, primaria y secundaria.
- Ubicación visible en el hero y contenido descriptivo en Contacto, independiente de las escenas animadas.
- Canonical, Open Graph y Twitter Cards preparados con una imagen local de 1200 × 630 píxeles.
- Datos estructurados `EducationalOrganization`, `WebSite` y las tres sedes `School`, con las direcciones y contactos institucionales. No se añadieron valoraciones, precios ni acreditaciones no verificados.
- Rutas `robots.txt` y `sitemap.xml`; el sitemap incluye la página principal, no los fragmentos de cada sección.
- Protección de vistas previas mediante `noindex` hasta configurar el dominio y habilitar expresamente la indexación.
- Cabeceras contra interpretación incorrecta de tipos MIME y enmarcado por otros sitios, política de referencia y permisos de cámara, micrófono y geolocalización desactivados.
- CSP básica para `frame-ancestors`, `object-src`, `base-uri` y `form-action`. No es una CSP estricta para scripts: endurecerla requiere validar por separado la hidratación de Next.js, los scripts de arranque y los estilos de GSAP.
- Eliminación de una referencia sin uso a la foto grupal que ya no existe y cuya sección se había retirado.

## Configuración necesaria antes de publicar

Definir estas variables en el entorno de compilación y ejecución del alojamiento:

```dotenv
SITE_URL=https://corporacioncyber.edu.pe/
SEARCH_INDEXING=true
```

El dominio oficial confirmado es `https://corporacioncyber.edu.pe/`, sin `www`, y también es el valor predeterminado del proyecto. `SITE_URL` permite definirlo explícitamente en el alojamiento: debe ser un origen HTTPS sin rutas, parámetros ni credenciales. Las variables no son contraseñas; `.env.example` documenta sus nombres.

Mantener `SEARCH_INDEXING=false` en los dominios temporales y en desarrollo. Las vistas previas identificadas por `VERCEL_ENV=preview` permanecen en `noindex` aunque la variable se active por error. El canonical y los datos estructurados apuntan al dominio oficial; el sitemap se publica con su URL únicamente al habilitar la indexación.

Cambiar las variables requiere recompilar y desplegar: los metadatos y las rutas de descubrimiento se generan durante el build.

## Comprobaciones de lanzamiento y posicionamiento

1. Verificar HTTP 200, canonical correcto, ausencia de `noindex`, imagen social y sitemap en el dominio definitivo. Mantener una única variante canónica entre HTTP/HTTPS y `www`/sin `www`.
2. Registrar el dominio en Google Search Console, verificar su propiedad y enviar `/sitemap.xml`. Comprobar la URL renderizada con la herramienta de inspección y los datos estructurados con las herramientas de Google.
3. Exportar las URLs importantes de WordPress antes de sustituirlo. Conservar contenido relevante o definir redirecciones 301 individuales hacia equivalentes reales; no redirigir indiscriminadamente todas las páginas eliminadas a la portada.
4. Confirmar teléfonos y horarios públicos, especialmente `912345678` del complejo deportivo, y mantener nombre, direcciones y teléfono coherentes con Google Business Profile y redes sociales.
5. Medir PageSpeed Insights y Core Web Vitals en producción. El vídeo, la precarga y las animaciones afectan a la experiencia y pueden retrasar la visualización del contenido principal. La ejecución en un navegador de pruebas no sustituye los datos de usuarios reales.
6. Para competir por búsquedas específicas, valorar páginas independientes y útiles de Inicial, Primaria, Secundaria y talleres. Actualmente las secciones son fragmentos de una sola página, no páginas con posicionamiento independiente. Los detalles cargados únicamente al abrir un modal tampoco deben ser la única fuente de información importante.

No se calculó ni se promete una puntuación Lighthouse o una posición en Google. Los metadatos, el sitemap y Schema.org ayudan a interpretar y descubrir el sitio; la posición también depende de contenido, competencia, reputación local y enlaces externos.

## Validación de los cambios

Pasaron 112 pruebas automatizadas, ESLint, TypeScript y el build de producción de Next.js 16.5.2. Se comprobó también la versión compilada con un navegador móvil y JavaScript activado y desactivado: sin errores de ejecución, con título y descripción nuevos, un único H1 y las cabeceras configuradas. `robots.txt` y `sitemap.xml` respondieron HTTP 200; las rutas sensibles comprobadas siguieron devolviendo HTTP 404.

La primera comprobación local se hizo antes de confirmar el dominio. Posteriormente se estableció `https://corporacioncyber.edu.pe/` como valor predeterminado y se verificó que una vista de pruebas conserva `noindex, follow`. Las pruebas automatizadas validan la URL canónica, los datos estructurados y la activación explícita de la indexación. Falta comprobar estos resultados en el dominio oficial después de la migración. Los cambios no se han desplegado.

## Fuentes

- [Google: aspectos básicos de SEO con JavaScript](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google: contenido de carga diferida](https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading)
- [Google: introducción a los datos estructurados](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- [Next.js: robots.txt](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots)
- [Next.js: sitemap.xml](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap)
- [Next.js: actualización de seguridad de diciembre de 2026](https://nextjs.org/blog/december-2026-security-release)
