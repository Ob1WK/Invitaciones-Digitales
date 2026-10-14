// Librería MIT incluida en lib/vendor (qrcode-generator 2.0.4).
import qrcode from './vendor/qrcode-generator.mjs'

// Matriz de módulos de un código QR (true = oscuro). Corrección de errores M: tolera suciedad al imprimir.
export function qrMatrix(text: string): boolean[][] {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size: number = qr.getModuleCount()
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => Boolean(qr.isDark(row, col))))
}
