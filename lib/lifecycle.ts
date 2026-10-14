// Ciclo de vida de la invitación: se elimina 30 días después de la fecha del evento y se avisa una semana antes.
export const RETENTION_DAYS = 30
export const WARNING_DAYS = 7
const DAY = 86400000
const TIME_ZONE = 'America/Argentina/Buenos_Aires'

// Fecha (AAAA-MM-DD) del evento más los días indicados, calculada en UTC para evitar corrimientos por horario.
export function addDays(isoDate: string, days: number) {
  const base = new Date(isoDate.slice(0, 10) + 'T00:00:00Z')
  return new Date(base.getTime() + days * DAY).toISOString().slice(0, 10)
}

export const deletionDate = (eventDate: string | null) => eventDate ? addDays(eventDate, RETENTION_DAYS) : null

// Día de hoy en Argentina (AAAA-MM-DD).
export function todayAR(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now)
}

export function formatDay(isoDate: string) {
  return new Date(isoDate.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })
}
