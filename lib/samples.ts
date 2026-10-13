// Datos de ejemplo de las vistas previas por tipo de evento (/temas/<diseño>?ocasion=<tipo>).
export type Sample = {
  label: string
  event_name: string
  event_date: string
  venue: string
  plan_id: 'full' | 'panel'
  content: Record<string, string>
}

export const DEFAULT_SAMPLE = 'casamiento'

export const SAMPLES: Record<string, Sample> = {
  casamiento: {
    label: 'casamiento',
    event_name: 'Sofía & Juan',
    event_date: '2027-11-07',
    venue: 'Un lugar especial para celebrar juntos',
    plan_id: 'full',
    content: {
      headline: 'NOS CASAMOS', time: '18:00',
      message: 'Queremos compartir este momento con vos.',
      itinerary: '18:00 · Bienvenida\n18:30 · Ceremonia\n20:00 · Cena y fiesta',
      dress_code: 'Elegante y cómodo. Vení con ganas de celebrar.',
      bank_alias: 'EJEMPLO.NO.TRANSFERIR',
    },
  },
  quince: {
    label: '15 años',
    event_name: 'Camila',
    event_date: '2027-09-18',
    venue: 'Un salón para festejar toda la noche',
    plan_id: 'full',
    content: {
      headline: 'MIS 15 AÑOS', time: '21:00',
      message: 'Quiero que seas parte de la noche más especial de mi vida. ¡Te espero para bailar y celebrar!',
      itinerary: '21:00 · Recepción\n21:30 · Vals\n22:30 · Cena\n00:00 · Fiesta',
      dress_code: 'Elegante. ¡Vení listo para bailar toda la noche!',
      bank_alias: 'EJEMPLO.NO.TRANSFERIR',
    },
  },
  cumpleanos: {
    label: 'cumpleaños',
    event_name: 'Los 30 de Martín',
    event_date: '2027-05-22',
    venue: 'Terraza con vista a la ciudad',
    plan_id: 'full',
    content: {
      headline: 'FESTEJAMOS', time: '21:30',
      message: 'Vení a festejar conmigo una nueva vuelta al sol. Habrá música, comida rica y buena compañía.',
      itinerary: '21:30 · Bienvenida\n22:30 · Torta y brindis\n23:00 · Fiesta',
      dress_code: 'Informal. Lo importante es que vengas.',
      bank_alias: 'EJEMPLO.NO.TRANSFERIR',
    },
  },
  bautismo: {
    label: 'bautismo',
    event_name: 'Bautismo de Mateo',
    event_date: '2027-04-17',
    venue: 'Parroquia y salón familiar',
    plan_id: 'full',
    content: {
      headline: 'UN DÍA MUY ESPECIAL', time: '11:30',
      message: 'Con mucha alegría te invitamos a compartir el bautismo de Mateo y a festejar en familia.',
      itinerary: '11:30 · Ceremonia\n13:00 · Almuerzo en familia\n16:00 · Torta y despedida',
      dress_code: 'Ropa cómoda y fresca para disfrutar el día.',
      bank_alias: 'EJEMPLO.NO.TRANSFERIR',
    },
  },
  babyshower: {
    label: 'baby shower',
    event_name: 'Baby shower de Lucía',
    event_date: '2027-03-13',
    venue: 'Casa de la abuela, jardín y galería',
    plan_id: 'full',
    content: {
      headline: 'ESTÁ POR LLEGAR', time: '16:00',
      message: 'Estamos esperando a nuestro bebé y queremos compartir esta alegría con vos.',
      itinerary: '16:00 · Bienvenida\n16:30 · Juegos\n17:30 · Merienda',
      dress_code: 'Colores pasteles si querés sumarte al tema.',
      bank_alias: 'EJEMPLO.NO.TRANSFERIR',
    },
  },
  empresa: {
    label: 'evento de empresa',
    event_name: 'Cena anual 2027',
    event_date: '2027-12-10',
    venue: 'Salón de eventos del centro',
    plan_id: 'panel',
    content: {
      headline: 'TE INVITAMOS', time: '20:30',
      message: 'Cerramos el año juntos con una noche para celebrar los logros de todo el equipo.',
      itinerary: '20:30 · Recepción y brindis\n21:30 · Cena\n23:00 · Sorteos y cierre',
      dress_code: 'Formal casual.',
    },
  },
}
