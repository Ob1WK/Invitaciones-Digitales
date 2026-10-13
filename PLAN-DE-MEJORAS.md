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

1. Recuperación de contraseña por correo y verificación de email, con un proveedor de correo definido.
2. Carga directa de fotos y música; actualmente se ingresan enlaces HTTPS.
3. Cambio o ampliación de plan después de crear un pedido, con ajuste del importe supervisado por el administrador.
4. Metadatos e imagen personalizada al compartir invitaciones; revisión visual en celulares reales.
5. Copia externa de respaldos y monitoreo de errores antes de aumentar el volumen de clientes.

La primera versión administra una invitación por cliente. Las respuestas públicas se identifican por un token de reintento del navegador; todavía no hay enlaces personales para editar una respuesta desde otro dispositivo.
