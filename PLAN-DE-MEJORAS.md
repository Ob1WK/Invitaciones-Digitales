# Invitaciones Digitales — estado y puesta en marcha

Actualizado el 9 de octubre de 2026.

## Implementado

- PostgreSQL nativo en la VPS de Ubuntu: base `invitaciones`, rol limitado `invitaciones_app`, conexión cifrada y certificado verificado desde la aplicación. Sin Supabase.
- Acceso propio con contraseñas cifradas, cookie de sesión HttpOnly y verificación del rol y estado en cada petición protegida.
- Administrador `gabrielanibaldi@gmail.com` creado. La contraseña y los secretos no se incluyen en Git.
- Registro público; precios y seis temas dentro del panel del cliente.
- Tres planes: WhatsApp, confirmaciones en panel y confirmaciones en panel con regalos.
- Pedido con importe tomado del servidor; aviso de transferencia; aprobación o suspensión manual desde el administrador.
- Precios y datos bancarios editables en `/admin/configuracion`. No se inventaron valores: el pedido queda deshabilitado hasta configurarlos.
- Editor del cliente habilitado después del pago: nombres, fecha, lugar, colores, mensaje, mapa, itinerario, vestimenta, música, imagen y álbum mediante enlaces.
- Invitación pública generada con React, sin ejecutar HTML ingresado por clientes; enlaces restringidos a HTTP/HTTPS.
- Confirmaciones persistentes con control de cupo y reintentos sin duplicar; reservas de regalos atómicas y panel para marcar la entrega.
- Navegación para regresar al inicio, al panel y desde las vistas previas.
- Interfaz renovada (13 de octubre de 2026): panel único para cliente y administración (`components/panel`), menú lateral en celulares, esqueletos de carga (`loading.tsx`) y pantallas de error con reintento, avisos y confirmaciones propios en lugar de `alert`/`confirm`, tipografías servidas con `next/font` y landing estática.
- Editor por secciones con vista previa de celular o escritorio, `Ctrl+S` y opción de descartar; invitados con filtros, exportación y plantilla de Excel; administración con búsqueda, filtros y pagos avisados destacados.
- Invitación pública: cuenta regresiva aislada, confirmación con botones y selector de cantidad, posibilidad de corregir la respuesta desde el mismo navegador y metadatos para compartir sin indexar.
- Landing y SEO (13 de octubre de 2026): precios de los planes leídos de la base (se regenera cada minuto y al guardar precios en `/admin/configuracion`), ícono de sobre (`app/icon1.svg`, `app/icon2.png`, `app/favicon.ico`, `app/apple-icon.png`), `robots.txt`, `sitemap.xml`, `manifest`, imagen para compartir, datos estructurados (Organization, WebSite, Service con ofertas y FAQPage), secciones de ocasiones y preguntas frecuentes. Para Google Search Console se puede definir `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.
- Direcciones cortas (13 de octubre de 2026): la invitación se publica en `/<dirección>` y el enlace personal de cada invitado en `/<dirección>/<nombre>-<código>`. El cliente elige su dirección en el editor (con aviso de disponibilidad y sugerencias si ya está en uso). Los enlaces anteriores `/inv/<dirección>` y `?i=<id>` redirigen a las direcciones nuevas. Nombres reservados en `lib/slug.ts`.

- Crecimiento y operación (14 de octubre de 2026), requiere `database/004-crecimiento.sql`:
  - Recuperación de contraseña (`/olvide`, `/restablecer`) y verificación de email, con enlaces de un solo uso. Al cambiar la contraseña se cierran las sesiones anteriores.
  - Correo transaccional por Resend (sin dependencias): verificación, pedido recibido, pago aprobado o suspendido, pago avisado (al administrador), nueva confirmación (al anfitrión) y avisos de eliminación. Sin `RESEND_API_KEY` y `EMAIL_FROM` no se envía nada y el sitio funciona igual.
  - Subida directa de foto de portada, música (MP3/M4A, hasta 4 MB) e imágenes de regalos. Se guardan en la base (`event_media`), se validan por contenido y se eliminan con la invitación. El enlace manual sigue disponible.
  - Invitación pública cacheada por dirección (se invalida al guardar, aprobar o suspender), imagen para compartir generada por invitación (`/<dirección>/opengraph-image`).
  - Límite de frecuencia por IP y por invitación en confirmaciones, regalos, registro, recuperación y subidas; el bloqueo de ingreso cuenta solo los intentos fallidos. Campo trampa en el registro.
  - Seguimiento por invitado: enviada, abierta (se ignoran las vistas previas de WhatsApp y redes) y recordada; botón de recordatorio por WhatsApp; filtros "Sin enviar" y "Enviadas sin abrir". La fecha límite de confirmación ahora bloquea respuestas nuevas.
  - Ciclo de vida: la invitación se elimina 30 días después de la fecha del evento (junto con invitados, regalos y archivos) y la cuenta queda lista para un pedido nuevo. Se avisa 7 días antes por email, en el panel y en la web (preguntas frecuentes y pedido). Lo ejecuta `/api/cron/lifecycle` (Vercel Cron diario, `vercel.json`, protegido con `CRON_SECRET`).
  - Medición: Plausible opcional (`NEXT_PUBLIC_PLAUSIBLE_DOMAIN`), embudo de 30 días en administración y registro estructurado de errores del servidor con aviso por email (`instrumentation.ts`).
  - CI en GitHub Actions y limpieza de plantillas HTML heredadas.

- Paquete de octubre de 2026 (14 de octubre), requiere `database/005-planes-y-terminos.sql`:
  - Términos y condiciones (`/terminos`) y política de privacidad (`/privacidad`), con casilla obligatoria al registrarse (queda registrada la fecha de aceptación) y aviso de privacidad junto al formulario de confirmación.
  - Cambio de plan: antes de avisar el pago se cambia libremente; con la invitación habilitada solo se puede mejorar, abonando la diferencia, que el administrador aprueba desde la ficha del cliente (o desde el resumen).
  - Galería de fotos de la invitación: hasta 12 fotos subidas desde el editor, con orden y cinco estilos (carrusel, mosaico, columnas, polaroid, cuadrícula) y vista ampliada.
  - Agregar al calendario (Google y archivo .ics) y código QR descargable del enlace de la invitación.
  - Aviso por email al administrador de cada cliente nuevo.

- Marketing sin publicidad (14 de octubre), requiere `database/006-origen-y-contacto.sql`.:
  - Origen de cada cuenta: el navegador recuerda la última campaña (`utm_source`, `utm_medium`, `utm_campaign`) o el sitio externo de la primera visita durante 60 días, y el registro lo guarda junto con la respuesta opcional a "¿Cómo nos conociste?". Se ve en la ficha del cliente, en el aviso de cliente nuevo y en el resumen ("De dónde llegan los registros", últimos 30 días).
  - WhatsApp de consultas editable en `/admin/configuracion`: botón flotante y enlace en las preguntas frecuentes de la landing, y "Ayuda por WhatsApp" en el panel del cliente. Vacío, no se muestra nada.
  - Después de confirmar asistencia (o de enviar la confirmación por WhatsApp en el plan Esencial) el invitado ve "¿Tenés un evento en camino? Armá tu invitación gratis", que abre el mismo diseño con `utm_source=invitacion&utm_medium=confirmacion&utm_campaign=<dirección>`.

### Orden obligatorio al publicar esta versión

1. Aplicar `database/004-crecimiento.sql`, `database/005-planes-y-terminos.sql` y `database/006-origen-y-contacto.sql` en la base de producción **antes** de publicar: el código nuevo lee columnas que esas actualizaciones agregan.
2. Cargar las variables nuevas en Production: `RESEND_API_KEY`, `EMAIL_FROM` (el dominio del remitente debe estar verificado en Resend), `CRON_SECRET` (cualquier valor aleatorio largo; Vercel lo envía solo al cron) y, opcional, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`. `ADMIN_EMAIL` recibe los avisos de pago y de error.
3. Publicar y revisar en Vercel > Cron Jobs que figure `/api/cron/lifecycle`.

## Publicación en Vercel

La versión funcional `8de9dd0` se publicó el 9 de octubre de 2026 en https://invitaciones-digitales-eta.vercel.app. Se verificaron el acceso del administrador, las consultas SQL, clientes, configuración, registro, temas y cierre de sesión en producción. Las cinco variables de conexión y sesión están guardadas como Secret únicamente en Production; la URL pública está como Config en Production.

La versión local usa una base de prueba independiente (`invitaciones_test`). Los precios y datos de transferencia de producción siguen pendientes de completar desde `/admin/configuracion`.

Procedimiento para futuras configuraciones o despliegues:

1. Abrir el proyecto `invitaciones-digitales` dentro de la cuenta `infocasocero`.
2. Cargar en el entorno Production las variables privadas preparadas en `.local/vercel.env`. Nunca subir este archivo al repositorio.
3. Variables necesarias: `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_SERVERNAME`, `DATABASE_CA`, `SESSION_SECRET` y `NEXT_PUBLIC_APP_URL`. El certificado CA debe conservar sus saltos de línea; el código también acepta secuencias literales `\n`.
4. Las credenciales SQL permanecen exclusivamente en el servidor de Next.js: no llevan prefijo `NEXT_PUBLIC_`.
5. Publicar el código actualizado y revisar que la compilación termine correctamente. La versión anterior de Supabase no funcionará con estas variables.
6. Ingresar como administrador, definir precios y datos de transferencia, y realizar un pedido de prueba desde otra cuenta. Confirmar el pago manualmente y comprobar editor, invitación, RSVP y regalos según el plan.
7. Eliminar las variables antiguas de Supabase cuando la versión nueva esté verificada. Para Preview usar una base separada; no copiar la base de producción indiscriminadamente a todos los entornos.

No se configuró cobro automático: el aviso del cliente no habilita la cuenta; el administrador verifica la transferencia y confirma el pago.

## Base y respaldos

- Esquema: `database/schema.sql`; ampliación comercial: `database/002-checkout.sql`; invitaciones personalizadas (cantidad de personas por invitado): `database/003-guest-invitations.sql`. Aplicarlos en ese orden con el rol de la aplicación. Mientras el 003 no esté aplicado el sitio funciona igual, con invitaciones abiertas.
- El acceso externo a PostgreSQL permite solamente SSL para esta base y este rol; las bases de otros proyectos no se habilitaron en las reglas de PostgreSQL.
- Respaldo nativo diario a las 04:15 UTC, retención de 14 días, archivos privados en `/var/backups/invitaciones-postgres`.
- Script y unidades: `database/backup-vps.sh`, `database/invitaciones-backup.service`, `database/invitaciones-backup.timer`.
- Se restauró un respaldo completo en una base temporal y se verificaron sus cuentas; la base temporal fue eliminada después.
- El conjunto anterior de Supabase quedó detenido. Sus volúmenes y respaldos anteriores se conservaron.
- El respaldo actual está en la misma VPS. Próxima mejora operativa: copia cifrada fuera de ese servidor y alerta por fallos.

## Comprobaciones

`npm run build`, `npm run lint` y `npm run check:static`.

Prueba integral: arrancar la app contra una base cuyo nombre termine en `_test`, con ambos esquemas aplicados, y ejecutar:

```sh
node --env-file=.env.local scripts/test-flow.mjs
```

La prueba modifica los precios y datos de transferencia de esa base de prueba; crea y elimina usuarios temporales. Comprueba registro, roles, aislamiento entre clientes, importe de servidor, aprobación, editor, contenido seguro, reservas simultáneas, RSVP, capacidad, suspensión y planes. Nunca ejecutarla contra producción.

## Próximas mejoras

1. Cambio o ampliación de plan después de crear un pedido, con ajuste del importe supervisado por el administrador.
2. Revisión visual en celulares reales de la subida de fotos, el editor y el seguimiento de invitados.
3. Copia externa de respaldos (los archivos subidos ahora también están en la base).
4. Cobro automático si en algún momento se quiere dejar de verificar transferencias a mano.

La primera versión administra una invitación por cliente. Las respuestas públicas se identifican por un token de reintento del navegador; todavía no hay enlaces personales para editar una respuesta desde otro dispositivo.
