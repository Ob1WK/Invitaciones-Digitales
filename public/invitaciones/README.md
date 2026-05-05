# Cómo agregar una nueva invitación

## Estructura de carpetas

Cada invitación o lista de regalos va en su propia carpeta dentro de `public/invitaciones/`:

```
public/
└── invitaciones/
    ├── naza-gaby/          ← slug del evento (igual al que pusiste en el panel admin)
    │   ├── index.html      ← la invitación
    │   └── regalos/
    │       └── index.html  ← la lista de regalos (opcional)
    ├── sofia-mateo/
    │   └── index.html
    └── cumple-lucia-30/
        └── index.html
```

## URLs resultantes

| Carpeta | URL pública |
|---|---|
| `public/invitaciones/naza-gaby/index.html` | `invitacionesdigitales.com/inv/naza-gaby` |
| `public/invitaciones/naza-gaby/regalos/index.html` | `invitacionesdigitales.com/inv/naza-gaby/regalos` |
| `public/invitaciones/sofia-mateo/index.html` | `invitacionesdigitales.com/inv/sofia-mateo` |

## Pasos para agregar un nuevo cliente

1. Creás el HTML de la invitación (como hacés ahora)
2. Creás la carpeta `public/invitaciones/[slug]/` y ponés el `index.html` adentro
3. Si tiene lista de regalos, ponés el HTML en `public/invitaciones/[slug]/regalos/index.html`
4. En el panel admin (`/admin/clientes/nuevo`), creás el cliente con el mismo `slug`
   y en "URL de la invitación" ponés: `https://invitacionesdigitales.com/inv/[slug]`
5. Hacés deploy en Vercel (o si ya está deployado, el deploy se actualiza automático al hacer push)

## Notas importantes

- El slug debe ser idéntico al nombre de la carpeta
- Si el HTML referencia imágenes o CSS externos, asegurate de que las rutas sean absolutas
  o relativas al `index.html` dentro de la misma carpeta
- Para assets compartidos (fuentes, imágenes comunes) podés ponerlos en `public/assets/`
