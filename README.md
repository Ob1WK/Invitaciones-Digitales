# Invitaciones Digitales

Aplicación Next.js 16 con PostgreSQL propio. Registro de clientes, elección de plan y tema, transferencia, aprobación del administrador y editor de invitaciones.

## Desarrollo

1. Instalar dependencias con `npm ci`.
2. Copiar `.env.example` a `.env.local` y completar credenciales de una base de desarrollo y un secreto de sesión aleatorio.
3. Aplicar `database/schema.sql` y `database/002-checkout.sql` con el rol de la aplicación. Crear el administrador con el ejemplo comentado del esquema usando una contraseña privada.
4. Ejecutar `npm run dev`.

Usar TLS con certificado verificado al conectar por Internet. `DATABASE_SSL=false` se reserva para una conexión local o un túnel SSH. Nunca agregar secretos al repositorio.

## Validación

```sh
npm run build
npm run lint
npm run check:static
node --env-file=.env.local scripts/test-flow.mjs
```

La prueba integral requiere la aplicación en ejecución y una base separada cuyo nombre termine en `_test`. Actualiza los ajustes comerciales de esa base y limpia sus cuentas temporales.

Consultar `PLAN-DE-MEJORAS.md` para el estado de la VPS, los respaldos y los pasos de publicación.
