// Genera los dos CSV de demostración. Todos los datos son ficticios.
// La semilla es fija: volver a ejecutarlo produce los mismos archivos.
import { mkdirSync, writeFileSync } from 'node:fs'

let semilla = 20260
const azar = () => {
  semilla = (semilla * 1103515245 + 12345) % 2147483648
  return semilla / 2147483648
}
const entre = (a, b) => a + Math.floor(azar() * (b - a + 1))
const dia = (n) => new Date(Date.UTC(2026, 8, 1 + n)).toISOString().slice(0, 10)
const mover = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10)

const conceptos = ['Pedido web', 'Venta en tienda', 'Servicio mensual', 'Venta mayorista', 'Suscripción']
const medios = ['Transferencia', 'Tarjeta', 'Depósito', 'Billetera digital']

const ventas = []
const banco = []
for (let i = 1; i <= 168; i++) {
  const id = `PAG-${String(1000 + i)}`
  const fecha = dia(Math.floor((i / 169) * 90))
  const base = azar() < 0.12 ? entre(150000, 890000) : entre(1800, 95000)
  const v = { id, fecha, monto: base, concepto: conceptos[entre(0, 4)], cliente: `Cliente ${String(entre(1, 60)).padStart(3, '0')}` }
  const b = { ref: id, fecha, monto: base, medio: medios[entre(0, 3)] }

  if ([9, 27, 48, 63, 88, 104, 131, 150, 166].includes(i)) { ventas.push(v); continue }     // no llegó al banco
  if ([15, 39, 71, 96, 122, 158].includes(i)) { banco.push(b); continue }                    // no está en ventas
  if ([12, 34, 57, 80, 109, 137, 161].includes(i)) b.monto -= [500, 1250, 90, 2000, 350, 10, 7500][[12, 34, 57, 80, 109, 137, 161].indexOf(i)]
  if ([20, 45, 68, 92, 115, 143].includes(i)) b.fecha = mover(fecha, [1, 2, 3, 1, 5, 2][[20, 45, 68, 92, 115, 143].indexOf(i)])
  if ([52, 127].includes(i)) { b.monto += 1500; b.fecha = mover(fecha, 2) }
  if ([31, 99].includes(i)) b.ref = ''                                                        // se cruza por fecha y monto
  if (i === 75) b.ref = 'PAG-1705'                                                            // cifras del código invertidas
  ventas.push(v)
  banco.push(b)
  if ([24, 60, 118].includes(i)) ventas.push({ ...v })                                        // duplicado en ventas
  if ([42, 84, 147, 155].includes(i)) banco.push({ ...b })                                    // duplicado en el banco
}

const dmy = (iso) => iso.split('-').reverse().join('/')
const punto = (c) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })
const coma = (c) => (c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 })
const comillas = (t) => (/[",;]/.test(t) ? `"${t}"` : t)

// Cada fuente usa su propio formato, como ocurre con archivos reales.
const csvVentas = ['Código de pago,Fecha de venta,Cliente,Concepto,Importe',
  ...ventas.map((v) => [v.id, dmy(v.fecha), v.cliente, v.concepto, comillas(punto(v.monto))].join(','))]
const csvBanco = ['Fecha operación;Referencia;Medio;Monto abonado',
  ...banco.map((b) => [b.fecha, b.ref, b.medio, coma(b.monto)].join(';'))]

const salida = new URL('../public/ejemplos/', import.meta.url)
mkdirSync(salida, { recursive: true })
writeFileSync(new URL('ventas_sistema.csv', salida), csvVentas.join('\n') + '\n')
writeFileSync(new URL('movimientos_banco.csv', salida), csvBanco.join('\n') + '\n')
console.log(`ventas_sistema.csv: ${ventas.length} registros; movimientos_banco.csv: ${banco.length} registros`)
