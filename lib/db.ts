import postgres from 'postgres'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('Falta configurar DATABASE_URL')
}

const globalForDb = globalThis as unknown as { db?: ReturnType<typeof postgres> }

export const db = globalForDb.db ?? postgres(databaseUrl, {
  max: 3,
  idle_timeout: 20,
  connect_timeout: 10,
  ssl: process.env.DATABASE_SSL === 'false' ? false : {
    rejectUnauthorized: true,
    ...(process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA.replace(/\\n/g, '\n') } : {}),
    ...(process.env.DATABASE_SSL_SERVERNAME ? { servername: process.env.DATABASE_SSL_SERVERNAME } : {}),
  },
})

if (process.env.NODE_ENV !== 'production') globalForDb.db = db
