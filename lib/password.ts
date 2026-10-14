// Política de contraseñas: largo mínimo, sin las más comunes y sin datos obvios de la cuenta.

const COMMON = new Set([
  '12345678', '123456789', '1234567890', '123123123', '11111111', '00000000', '87654321', '12341234', '123456a', 'abc12345',
  'password', 'password1', 'password123', 'passw0rd', 'contrasena', 'contraseña', 'contrasena1', 'contraseña1', 'contrasena123',
  'qwertyui', 'qwerty123', 'qwertyuiop', 'asdfghjk', 'asdf1234', 'zxcvbnm1', 'iloveyou', 'letmein1', 'admin123', 'administrador',
  'bienvenido', 'bienvenida', 'argentina', 'argentina1', 'argentina123', 'boca1234', 'bocajuniors', 'riverplate', 'riber123',
  'messi1010', 'maradona10', 'casamiento', 'invitaciones', 'invitacion', 'matrimonio', 'te quiero', 'tequiero', 'teamo123',
  'fiesta123', 'cumple123', 'cumpleanos', 'cumpleaños', 'princesa', 'princesa1', 'mariposa', 'estrella', 'estrella1',
])

const KEYBOARD_RUNS = ['qwerty', 'asdfgh', 'zxcvbn', '123456', '234567', '345678', '456789', 'abcdef']

// Devuelve el motivo por el que la contraseña no sirve, o null si es aceptable.
export function passwordProblem(password: string, context: { email?: string; name?: string } = {}) {
  if (password.length < 8) return 'Usá al menos 8 caracteres.'
  if (Buffer.byteLength(password) > 72) return 'La contraseña es demasiado larga (máximo 72 bytes).'
  const lower = password.toLowerCase()
  const plain = lower.normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (COMMON.has(lower) || COMMON.has(plain)) return 'Esa contraseña es muy común. Elegí otra más difícil de adivinar.'
  if (/^(.)\1+$/.test(password)) return 'Evitá repetir el mismo carácter.'
  if (/^\d+$/.test(password) && password.length < 12) return 'Una contraseña solo de números es fácil de adivinar. Sumá letras.'
  if (KEYBOARD_RUNS.some(run => plain.includes(run)) && new Set(plain).size <= 10) return 'Evitá secuencias del teclado como “qwerty” o “123456”.'
  const local = context.email?.split('@')[0]?.toLowerCase()
  if (local && local.length >= 4 && plain.includes(local)) return 'La contraseña no puede contener tu email.'
  const first = context.name?.trim().split(/\s+/)[0]?.toLowerCase()
  if (first && first.length >= 4 && plain === first) return 'La contraseña no puede ser tu nombre.'
  return null
}
