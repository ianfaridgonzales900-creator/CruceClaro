import Papa from 'papaparse'
import type { ArchivoCSV, Mapeo } from './tipos'

export class ErrorArchivo extends Error {}

const LIMITE_MB = 25

/** Lee el texto como UTF-8 y, si no es válido, como Windows-1252 (Excel). */
export function decodificar(datos: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(datos)
  } catch {
    return new TextDecoder('windows-1252').decode(datos)
  }
}

export async function leerArchivo(archivo: File): Promise<ArchivoCSV> {
  if (/\.(xlsx?|xlsm|ods|numbers)$/i.test(archivo.name)) {
    throw new ErrorArchivo('Este archivo es una hoja de cálculo. Ábrelo y guárdalo como CSV para poder cargarlo.')
  }
  if (!/\.(csv|txt|tsv)$/i.test(archivo.name)) {
    throw new ErrorArchivo('Este tipo de archivo no se puede leer. Elige un archivo con extensión .csv.')
  }
  if (archivo.size > LIMITE_MB * 1024 * 1024) {
    throw new ErrorArchivo(`El archivo supera los ${LIMITE_MB} MB. Divídelo por periodos y vuelve a intentarlo.`)
  }
  return interpretarCSV(decodificar(await archivo.arrayBuffer()), archivo.name)
}

export function interpretarCSV(texto: string, nombre: string): ArchivoCSV {
  const contenido = texto.replace(/^\uFEFF/, '')
  if (!contenido.trim()) throw new ErrorArchivo('El archivo está vacío. Elige uno que tenga una cabecera y registros.')
  if (contenido.includes('\0')) {
    throw new ErrorArchivo('El contenido no es texto CSV. Vuelve a exportarlo desde su origen en formato CSV.')
  }

  const { data, errors } = Papa.parse<string[]>(contenido, { skipEmptyLines: false })
  const vacia = (f: string[]) => f.every((v) => !v.trim())
  const inicio = data.findIndex((f) => !vacia(f))
  const cabecera = data[inicio]

  if (cabecera.length < 2) {
    throw new ErrorArchivo('Solo se encontró una columna. Se necesitan al menos dos: fecha y monto, separadas por coma, punto y coma o tabulación.')
  }

  const columnas: string[] = []
  cabecera.forEach((c, i) => {
    const base = c.trim() || `Columna ${i + 1}`
    let nombreCol = base
    for (let k = 2; columnas.includes(nombreCol); k++) nombreCol = `${base} (${k})`
    columnas.push(nombreCol)
  })

  const filas: ArchivoCSV['filas'] = []
  let irregulares = 0
  data.forEach((f, i) => {
    if (i <= inicio || vacia(f)) return
    if (f.length !== columnas.length) irregulares++
    const valores: Record<string, string> = {}
    columnas.forEach((c, j) => (valores[c] = (f[j] ?? '').trim()))
    filas.push({ fila: i + 1, valores })
  })

  if (filas.length === 0) throw new ErrorArchivo('El archivo tiene cabecera, pero ningún registro debajo.')

  const avisos: string[] = []
  if (irregulares > 0) {
    avisos.push(
      irregulares === 1
        ? '1 fila tiene más o menos columnas que la cabecera. Revísala en la vista previa.'
        : `${irregulares} filas tienen más o menos columnas que la cabecera.`,
    )
  }
  if (errors.some((e) => e.type === 'Quotes')) avisos.push('Hay comillas sin cerrar; algunas filas podrían haberse unido.')

  return { nombre, columnas, filas, avisos }
}

const PISTAS = {
  id: /(^|\s)(id|identificador|codigo|referencia|ref|folio|operacion|transaccion|transaction|factura|comprobante|voucher|nro|numero)(\s|$)/,
  fecha: /(fecha|date|dia|emision|vencimiento)/,
  monto: /(monto|importe|amount|total|valor)/,
  // Nombres menos claros: «Código de pago» es un identificador, no un monto.
  montoProbable: /(abono|cargo|pago|precio|debito|credito)/,
}

const simplificar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Propone el papel de cada columna según su nombre. El usuario puede cambiarlo. */
export function sugerirMapeo(columnas: string[]): Mapeo {
  const usadas = new Set<string>()
  const buscar = (patron: RegExp) => {
    const col = columnas.find((c) => !usadas.has(c) && patron.test(simplificar(c)))
    if (col) usadas.add(col)
    return col
  }
  // La fecha va primero: «Fecha de operación» no debe tomarse como identificador.
  const fecha = buscar(PISTAS.fecha) ?? ''
  const montoClaro = buscar(PISTAS.monto)
  const id = buscar(PISTAS.id) ?? null
  const monto = montoClaro ?? buscar(PISTAS.montoProbable) ?? ''
  return { id, fecha, monto, formatoFecha: 'auto', decimal: 'auto' }
}
