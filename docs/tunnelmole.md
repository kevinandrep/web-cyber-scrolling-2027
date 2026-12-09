# Exponer el servidor de desarrollo con Tunnelmole

Si la aplicación responde correctamente en `http://localhost:3000`, pero el túnel muestra `502 Bad Gateway` y el cliente Tunnelmole registra `200 OK`, se puede probar el proxy local incluido. El proxy transforma las respuestas HTTP completas a una longitud fija y elimina los encabezados de transferencia de cada conexión, sin modificar el contenido ni la configuración de Next.js.

## Vista previa recomendada

Para comprobar animaciones e interacciones a través del túnel, usar la compilación de producción. El servidor de desarrollo de Next.js 16 utiliza un WebSocket para HMR y depuración de React. Si el servicio de túneles no transporta esa conexión, los scripts pueden descargarse correctamente y, aun así, la hidratación puede quedar esperando el canal de depuración. El proxy HTTP no puede añadir soporte WebSocket al servicio público.

Mantener estas tres terminales abiertas:

```powershell
# Terminal 1: compilar y arrancar la vista previa en el puerto 3000.
pnpm build
pnpm start

# Terminal 2: proxy local, puerto 3001 hacia Next.js en el 3000.
pnpm dev:tunnel-proxy

# Terminal 3: túnel público hacia el proxy.
pnpm dlx tunnelmole 3001
```

Si ya hay un `pnpm dev` en el puerto 3000, detenerlo antes con `Ctrl+C`. Si el proxy y Tunnelmole ya están activos, pueden permanecer abiertos: al arrancar `pnpm start` en el mismo puerto, reenviarán la nueva versión sin cambiar la URL pública. Recargar el navegador después del cambio.

Abrir la URL HTTPS que devuelve Tunnelmole. El proxy escucha únicamente en `127.0.0.1`; el cliente Tunnelmole es quien publica el acceso remoto. Esta vista previa conserva GSAP, la mascota de escritorio y los enlaces de contacto por WhatsApp, pero no tiene recarga automática: repetir `pnpm build` después de editar el código.

Para detener la prueba, cerrar cada proceso con `Ctrl+C` en su terminal. El sitio no necesita este proxy en producción. No es necesario modificar el comando habitual `pnpm dev`.

## Desarrollo con recarga automática

Para trabajar con `pnpm dev` y HMR a distancia, el servicio de túneles debe admitir WebSocket de extremo a extremo. No desactivar las animaciones ni modificar sus componentes para corregir un error de transporte del canal de desarrollo.

Los puertos se pueden cambiar con `TUNNEL_PROXY_PORT` y `TUNNEL_TARGET_PORT`. Las respuestas se almacenan temporalmente en memoria hasta un máximo de 64 MiB. El proxy está diseñado para respuestas HTTP finitas de desarrollo; no debe utilizarse para eventos SSE continuos. Reenvía las actualizaciones WebSocket cuando el cliente del túnel las admite, pero no añade soporte WebSocket a un servicio de túneles que no lo ofrezca.
