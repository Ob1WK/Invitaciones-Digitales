# Invitaciones Digitales: base nueva y plan de mejoras

Revisión del 8 de octubre de 2026. El propietario confirmó que el proyecto nunca estuvo en uso y que corresponde crear una base nueva, sin importar datos anteriores.

## Estado real

- Aplicación: Next.js 16.2.4, React 19 y Supabase para autenticación, consultas y archivos.
- VPS: Ubuntu 22.04.5, 4 núcleos, 7,6 GiB de RAM y 73 GB de disco. Al terminar la instalación quedaron aproximadamente 23 GB libres.
- La VPS ya ejecutaba Hestia, correo, PostgreSQL, MariaDB, varios sitios, Saleor y un servidor de juegos. Por eso se instaló un conjunto reducido y aislado de Supabase.
- Supabase oficial `self-hosted/v0.8.2` está instalado en `/opt/invitaciones-supabase/project`, con PostgreSQL 17, Auth, REST, Storage, Imgproxy, Studio y Envoy.
- La API escucha únicamente en `127.0.0.1:18080`. No está publicada en Internet hasta definir un subdominio y HTTPS.
- Las tablas `clients`, `events`, `guests` y `gifts` están creadas con RLS. También existe el bucket privado `invitaciones`, con límite de 50 MB por archivo.
- No hay configuración real de origen en esta copia: `.env.example` contiene valores de ejemplo.
- Los secretos generados permanecen en `/opt/invitaciones-supabase/project/.env`, con permisos de lectura restringidos. No se copiaron al repositorio ni a este documento.
- Se validaron usuarios administrativos y normales, inicio de sesión, lectura por API, aislamiento entre dos clientes, carga/descarga/eliminación de archivos y persistencia después de reiniciar los servicios. Los datos de prueba fueron eliminados.
- Hay un respaldo local diario de base y archivos a las 04:15 UTC, con retención de siete días, en `/var/backups/invitaciones-digitales`. El primer respaldo se ejecutó correctamente.

**Pendiente para conectar la aplicación:** elegir un subdominio, apuntarlo a la VPS, configurar HTTPS y proporcionar el correo definitivo del administrador. Después se actualizarán las URL de Supabase y las variables del despliegue de Next.js. También falta configurar SMTP si se usarán invitaciones o recuperación de contraseña por correo.

## Instalación realizada y próximos pasos

La opción con menos cambios en esta aplicación es instalar Supabase en la VPS. Mover solamente PostgreSQL obligaría además a reemplazar autenticación, acceso a datos y almacenamiento en la aplicación.

1. **Publicar la API con HTTPS.** Elegir un subdominio del proyecto y apuntarlo a `148.113.167.55`. Crear el proxy en Hestia hacia `127.0.0.1:18080`, emitir el certificado y actualizar `SUPABASE_PUBLIC_URL` y `API_EXTERNAL_URL`.
2. **Conectar la app.** Configurar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL` y `NEXT_PUBLIC_APP_URL` en el entorno correspondiente. La clave privilegiada debe permanecer exclusivamente en el servidor. El cambio de variables públicas requiere reconstruir el frontend.
3. **Crear el administrador.** Usar el correo definido por el propietario y probar inicio y cierre de sesión. Configurar SMTP si se mantendrán invitaciones y recuperación de contraseña por correo.
4. **Endurecer los permisos.** El esquema original permite operaciones demasiado amplias sobre el propio perfil y los propios eventos. Corregir las API administrativas y esas políticas antes de habilitar clientes reales.
5. **Probar restauración y copia externa.** El respaldo automático actual está en el mismo disco que la VPS. Restaurarlo en un entorno separado y enviar una copia cifrada a otro proveedor para cubrir la pérdida completa del servidor.

Referencia de instalación y requisitos: [Supabase con Docker](https://supabase.com/docs/guides/self-hosting/docker). Referencias de [creación de buckets](https://supabase.com/docs/guides/storage/buckets/creating-buckets) y [seguridad por fila](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Prioridad 0: cerrar fallas antes de habilitar clientes

| Hallazgo en el código | Cambio necesario | Cómo comprobarlo |
| --- | --- | --- |
| Las rutas de `app/api/admin/` usan la clave privilegiada sin verificar sesión ni administrador. El middleware solo cubre páginas, no esas API. | Crear una comprobación común de administrador y ejecutarla en cada operación antes de leer o modificar datos. Mantener la clave privilegiada en módulos exclusivos del servidor. | Visitante recibe 401; cliente normal recibe 403; administrador puede operar. Probar también carga de archivos y eliminación de usuarios. |
| `clients_own` permite todas las operaciones sobre el propio perfil, incluido cambiar `is_active`. `events_own` también permite al cliente crear y alterar sus eventos sin límites comerciales. | Separar permisos de lectura y edición. Reservar activación, asignación de eventos y estados de publicación al administrador. Restringir columnas y operaciones, además de filas. | Un cliente no puede reactivarse, ampliar su plan ni publicar un evento manipulando directamente la API de datos. |
| Desactivar un cliente solo cambia una columna. Ni las políticas ni las rutas públicas aplican de forma consistente esa decisión. | Definir si la suspensión bloquea panel, escritura y/o publicación, y aplicar esa regla en servidor y base. | Una cuenta suspendida no puede eludir la restricción con una sesión previamente abierta. |
| `public/scripts/gifts-widget.js` y la invitación de ejemplo interpolan texto e imágenes de regalos en `innerHTML`. | Crear elementos con texto seguro y validar URL de imágenes. Separar el contenido HTML de invitaciones del origen del panel o aislarlo adecuadamente. | Un nombre o descripción con etiquetas se muestra como texto y no ejecuta código. |
| `app/api/public/gifts/route.ts` devuelve todas las columnas, incluido `reserved_by`, y no filtra eventos desactivados. | Consultar el evento una vez; verificar publicación y devolver solo campos públicos. | Un visitante no recibe nombres de quienes reservaron ni información de eventos ocultos. |
| Las API tienen validación limitada y la carga de archivos no limita explícitamente cantidad, tamaño o nombres. | Validar datos en servidor, normalizar identificadores, limitar importaciones y archivos, y devolver errores comprensibles. | Datos inválidos no dejan registros parciales ni consumen recursos sin límite. |

## Prioridad 1: completar lo que se ofrece al cliente

1. **Confirmación de asistencia que se guarde.** `submitRSVP` en la invitación de ejemplo solo prepara un mensaje de WhatsApp y muestra éxito. Agregar una confirmación persistente con un enlace o token del invitado, validación de acompañantes y cupo. Mostrar éxito después de guardar; WhatsApp puede quedar como complemento. Criterio: el panel refleja la respuesta incluso si el invitado no envía un mensaje.
2. **Reserva real de regalos.** El botón de `gifts-widget.js` solo muestra un aviso. Implementar una reserva atómica que cambie únicamente un regalo disponible y resuelva dos intentos simultáneos sin duplicarlo. Criterio: dos personas no pueden reservar el mismo regalo y el panel muestra el estado real.
3. **Alta de cliente sin estados incompletos.** La creación de usuario, perfil y evento son pasos separados. Validar primero; usar una transacción para perfil y evento y una compensación controlada si falla después de crear el usuario. Criterio: un slug repetido no deja una cuenta huérfana.
4. **Guardar y mostrar errores correctamente.** Varios componentes actualizan su estado visual sin comprobar `res.ok`. Agregar manejo de errores, reintento y estados de carga. Criterio: si el servidor rechaza una acción, la interfaz no informa que se guardó o eliminó.
5. **Decidir el modelo de eventos.** Los paneles usan `.single()` por cliente, pero la base admite varios eventos. Para la primera versión, elegir un evento por cliente y garantizarlo con una restricción única; si se necesitan varios, incorporar un selector y revisar todas las consultas.
6. **Completar acceso y recuperación.** Implementar recuperación de contraseña, mensajes claros para cuentas suspendidas y gestión de errores en el callback de autenticación. Cambiar el cierre de sesión a una operación POST coherente con el formulario.

## Prioridad 2: facilitar las ventas y reducir el trabajo manual

1. **Arreglar el contacto.** La portada tiene un WhatsApp de ejemplo (`5491100000000`). Configurar el número real y mensajes que incluyan la plantilla elegida.
2. **Unificar las demostraciones.** El iframe usa `/invitaciones/naza-gaby/index.html`, pero el botón de pantalla completa usa `/inv/naza-gaby`, que depende del bucket. La demo estática tampoco obtiene el slug que espera su lista de regalos. Darle un circuito de demostración consistente y datos ficticios explícitos.
3. **Definir paquetes y condiciones visibles.** Mostrar qué incluye cada opción, plazo de entrega, cantidad de revisiones, duración de publicación y precio definido por el negocio. No hace falta implementar cobros automáticos antes de validar las primeras ventas.
4. **Crear un formulario de contenido por evento.** Nombres, fecha, horarios, lugares, fotos, textos y enlaces. Generar la invitación desde la plantilla seleccionada, con vista previa y publicación separadas, para reducir la edición manual de HTML.
5. **Revisar las seis plantillas en celular.** Comprobar lectura, contraste, formularios, navegación por teclado, mapas, música y tiempos de carga. Corregir textos con codificación dañada en la invitación de ejemplo y reemplazar fechas y contenido de muestra donde corresponda.
6. **Mejorar cómo se comparten los enlaces.** Agregar título, descripción e imagen específicos por evento para WhatsApp y redes. Evitar indexar paneles y decidir explícitamente si las invitaciones deben aparecer en buscadores.
7. **Medir lo necesario para vender.** Registrar consultas, plantilla solicitada, pedidos pagados y entregas. Agregar métricas de apertura o embudo cuando ayuden a tomar decisiones, sin almacenar datos personales innecesarios.

## Prioridad 3: mantenimiento y crecimiento

- Instalar dependencias respetando el archivo de versiones y ejecutar lint, revisión de tipos y compilación antes de cada despliegue. Leer primero las guías de esta versión en `node_modules/next/dist/docs/`, como indica `AGENTS.md`.
- Revisar la convención de `middleware.ts` al actualizar o corregir Next.js, siguiendo la documentación incluida en la versión instalada.
- Auditar dependencias, especialmente el procesamiento de planillas con `xlsx`, y elegir una versión o alternativa mantenida tras verificar compatibilidad. No cambiar todas las dependencias de golpe.
- Retirar `@ts-nocheck` y reemplazar tipos `any` en los circuitos que se modifiquen. Generar tipos de base y mantener migraciones versionadas.
- Automatizar pruebas de autorización, aislamiento entre clientes, RSVP y reservas simultáneas. Son las comprobaciones de mayor valor para este negocio.
- Registrar errores de aplicación y fallos de copias de seguridad sin guardar contraseñas, claves o datos sensibles en logs.
- Agregar paginación a invitados y clientes cuando el volumen lo requiera; después optimizar consultas medidas, no por anticipado.

## Orden sugerido de trabajo

1. Definir subdominio, HTTPS, URL pública de la app y correo administrador.
2. Corregir autorización, políticas, manejo de HTML y exposición de datos.
3. Conectar y desplegar la app contra la nueva base.
4. Completar RSVP, reservas y altas consistentes.
5. Ensayar la restauración del respaldo en un entorno separado.
6. Publicar una demo funcional, configurar contacto y paquetes, y comenzar con un piloto pequeño.
7. Automatizar la personalización según el trabajo repetitivo observado en ese piloto.

## Alcance de esta revisión

Se inspeccionaron el esquema, las API, autenticación, paneles, widgets y la invitación de ejemplo. La base nueva y sus servicios sí se instalaron y probaron en la VPS. Los hallazgos de la aplicación siguen siendo una revisión de código: todavía no se modificó el código funcional ni se desplegó la app contra la nueva URL. No se ejecutaron compilación ni lint porque esta copia no tiene dependencias instaladas y `npm` no está disponible en el entorno de comandos actual.
