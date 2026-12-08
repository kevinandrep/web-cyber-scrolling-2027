# Formulario de contacto con Google Workspace

El formulario envía las consultas a `kevin.pizarro@corporacioncyber.edu.pe` mediante una ruta de Next.js en Node.js y SMTP de Gmail. Las credenciales se leen únicamente en el servidor. No se usa Resend ni se incluye la contraseña en el navegador.

## Configuración local

1. Instalar las dependencias con `pnpm add nodemailer` y `pnpm add -D @types/nodemailer`.
2. Completar `.env.local` con `SMTP_USER`, `SMTP_APP_PASSWORD` y `CONTACT_TO`. La cuenta de `SMTP_USER` debe ser la que generó la contraseña de aplicación. El destinatario puede ser la misma cuenta.
3. Guardar la contraseña de aplicación de Google en `SMTP_APP_PASSWORD`, no la contraseña habitual. Se aceptan los espacios de separación que muestra Google.
4. Reiniciar `pnpm dev` después de cambiar las variables.
5. Enviar una consulta de prueba desde el formulario y comprobar la recepción en Gmail, incluida la carpeta de spam.

`.env.local` está excluido de Git. `.env.example` documenta las variables sin valores. No usar variables `NEXT_PUBLIC_` para estas credenciales.

## Publicación

Configurar las mismas variables privadas en el hosting y volver a desplegar. El hosting debe permitir funciones de servidor Node.js y conexiones salientes a `smtp.gmail.com:465` con TLS. Una exportación puramente estática no puede ejecutar esta ruta.

El remitente es la cuenta autenticada; si el visitante facilita correo, se usa como `Reply-To`. Si solo facilita teléfono, este se incluye en el cuerpo del mensaje. El servidor fija el destinatario y vuelve a validar los datos con Zod. El modal de éxito aparece únicamente después de que Gmail acepte el mensaje; esa aceptación no garantiza su entrega final en la bandeja de entrada.

La ruta comprueba el origen, limita el cuerpo a 16 KiB y añade un campo trampa para bots. El límite de solicitudes es de cinco por dirección y diez minutos, con un máximo global de sesenta por diez minutos, por instancia. En un despliegue distribuido, configurar además un límite compartido en el hosting o gateway; los límites en memoria no se comparten entre instancias y se reinician al reiniciar el proceso. El proxy del hosting debe controlar el encabezado `X-Forwarded-For`.

Si falta configuración, el formulario conserva los datos y muestra una alternativa de contacto. Los fallos SMTP no exponen credenciales ni mensajes internos al cliente. Las pruebas automatizadas usan un transporte simulado y no envían correos reales.
