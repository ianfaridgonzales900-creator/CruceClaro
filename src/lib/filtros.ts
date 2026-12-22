import type { Estado, Resultado, TipoInconsistencia } from './tipos'

export interface Filtros {
  texto: string
  estado: Estado | ''
  tipo: TipoInconsistencia | ''
  desde: string
  hasta: string
  min: string
  max: string
}

export const SIN_FILTROS: Filtros = { texto: '', estado: '', tipo: '', desde: '', hasta: '', min: '', max: '' }

/** Un resultado pasa si cualquiera de sus dos registros cumple el rango. */
export function filtrar(resultados: Resultado[], f: Filtros): Resultado[] {
  const texto = f.texto.trim().toLowerCase()
  const limite = (v: string, defecto: number) =>
    v.trim() === '' || Number.isNaN(Number(v)) ? defecto : Math.round(Number(v) * 100)
  const min = limite(f.min, -Infinity)
  const max = limite(f.max, Infinity)
  const hayMonto = min !== -Infinity || max !== Infinity
  return resultados.filter((r) => {
    if (f.estado && r.estado !== f.estado) return false
    if (f.tipo && r.tipo !== f.tipo) return false
    const lados = [r.a, r.b].filter((x) => x !== null)
    if ((f.desde || f.hasta) &&
      !lados.some((l) => l.fecha !== null && (!f.desde || l.fecha >= f.desde) && (!f.hasta || l.fecha <= f.hasta))) return false
    if (hayMonto && !lados.some((l) => l.monto !== null && l.monto >= min && l.monto <= max)) return false
    if (texto) {
      const pajar = lados
        .map((l) => `${l.id} ${l.monto === null ? '' : (l.monto / 100).toFixed(2)}`).join(' ') + ' ' + r.motivo
      if (!pajar.toLowerCase().includes(texto)) return false
    }
    return true
  })
}
