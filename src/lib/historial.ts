import type { Analisis } from './tipos'

const INDICE = 'cruceclaro:historial'
const DETALLE = 'cruceclaro:analisis:'
const MAXIMO = 20

export type EntradaHistorial = Omit<Analisis, 'resultados' | 'avisos'> & { conDetalle: boolean }

export function listar(): EntradaHistorial[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(INDICE) ?? '[]')
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

export function abrir(id: string): Analisis | null {
  try {
    return JSON.parse(localStorage.getItem(DETALLE + id) ?? 'null')
  } catch {
    return null
  }
}

/**
 * Guarda el análisis. Si el navegador no tiene espacio para el detalle,
 * conserva solo los indicadores. Devuelve lo que se logró guardar.
 */
export function guardar(analisis: Analisis): 'completo' | 'resumen' | 'nada' {
  const { resultados: _r, avisos: _a, ...base } = analisis
  let conDetalle = true
  try {
    localStorage.setItem(DETALLE + analisis.id, JSON.stringify(analisis))
  } catch {
    conDetalle = false
  }
  try {
    const todas = [{ ...base, conDetalle }, ...listar().filter((e) => e.id !== analisis.id)]
    todas.slice(MAXIMO).forEach((e) => localStorage.removeItem(DETALLE + e.id))
    localStorage.setItem(INDICE, JSON.stringify(todas.slice(0, MAXIMO)))
    return conDetalle ? 'completo' : 'resumen'
  } catch {
    try { localStorage.removeItem(DETALLE + analisis.id) } catch { /* almacenamiento bloqueado */ }
    return 'nada'
  }
}

export function eliminar(id: string) {
  try {
    localStorage.removeItem(DETALLE + id)
    localStorage.setItem(INDICE, JSON.stringify(listar().filter((e) => e.id !== id)))
  } catch { /* almacenamiento bloqueado */ }
}

export function vaciar() {
  listar().forEach((e) => eliminar(e.id))
}
