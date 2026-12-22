import Papa from 'papaparse'
import { ESTADOS, TIPOS } from './estados'
import type { Resultado } from './tipos'

/** Evita que Excel ejecute como fórmula un texto que venga del archivo. */
const seguro = (t: string) => (/^[=+\-@\t\r]/.test(t) ? `'${t}` : t)
const monto = (c: number | null | undefined) => (c === null || c === undefined ? '' : (c / 100).toFixed(2))

export function resultadosACSV(resultados: Resultado[]): string {
  const filas = resultados.map((r) => ({
    'Identificador': seguro(r.a?.id || r.b?.id || ''),
    'Identificador en B': seguro(r.b?.id ?? ''),
    'Monto fuente A': monto(r.a?.monto),
    'Monto fuente B': monto(r.b?.monto),
    'Diferencia de monto': monto(r.difMonto),
    'Fecha fuente A': r.a?.fecha ?? '',
    'Fecha fuente B': r.b?.fecha ?? '',
    'Diferencia en días': r.difDias ?? '',
    'Estado de conciliación': ESTADOS[r.estado].nombre,
    'Tipo de inconsistencia': TIPOS[r.tipo].nombre,
    'Motivo': r.motivo,
    'Fila en A': r.a?.fila ?? '',
    'Fila en B': r.b?.fila ?? '',
  }))
  return Papa.unparse(filas, { newline: '\r\n' })
}

export function descargarCSV(resultados: Resultado[], nombre: string) {
  // La marca BOM hace que Excel reconozca los acentos.
  const url = URL.createObjectURL(new Blob(['\uFEFF', resultadosACSV(resultados)], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
