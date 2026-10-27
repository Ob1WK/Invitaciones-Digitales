# Invitaciones Digitales

Aplicación Next.js 16 con PostgreSQL propio. Registro de clientes, elección de plan y tema, transferencia, aprobación del administrador y editor de invitaciones.

## Desarrollo

1. Instalar dependencias con `npm ci`.
2. Copiar `.env.example` a `.env.local` y completar credenciales de una base de desarrollo y un secreto de sesión aleatorio.
3. Aplicar con el rol de la aplicación, en este orden: `database/schema.sql`, `002-checkout.sql`, `003-guest-invitations.sql`, `004-crecimiento.sql`, `005-planes-y-terminos.sql`, `006-origen-y-contacto.sql`, `007-sandbox-y-cupones.sql` y `008-cupones-gratis.sql`. Crear el administrador con el ejemplo comentado del esquema usando una contraseña privada.
4. Ejecutar `npm run dev`.

Usar TLS con certificado verificado al conectar por Internet. `DATABASE_SSL=false` se reserva para una conexión local o un túnel SSH. Nunca agregar secretos al repositorio.

## Validación

```sh
npm run lint
npm run typecheck
npm run build
npm run check:static
npm run test:flow
```

El mismo recorrido corre en cada push con GitHub Actions (`.github/workflows/ci.yml`) sobre un PostgreSQL efímero.

La prueba integral requiere la aplicación en ejecución y una base separada cuyo nombre termine en `_test`. Actualiza los ajustes comerciales de esa base y limpia sus cuentas temporales.

Consultar `PLAN-DE-MEJORAS.md` para el estado de la VPS, los respaldos y los pasos de publicación.
