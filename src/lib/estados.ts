import type { LineaPuente } from './motor'
import type { Estado, TipoInconsistencia } from './tipos'

export const ESTADOS: Record<Estado, { nombre: string; plural: string; color: string }> = {
  conciliado: { nombre: 'Conciliado', plural: 'Conciliadas', color: '#00a888' },
  pendiente: { nombre: 'Pendiente', plural: 'Pendientes', color: '#d28e05' },
  diferencia: { nombre: 'Con diferencia', plural: 'Con diferencias', color: '#e24d8b' },
  duplicado: { nombre: 'Duplicado', plural: 'Duplicados', color: '#338ced' },
}
export const ORDEN_ESTADOS: Estado[] = ['conciliado', 'pendiente', 'diferencia', 'duplicado']

export const TIPOS: Record<TipoInconsistencia, { nombre: string; estado: Estado }> = {
  ninguna: { nombre: 'Sin inconsistencia', estado: 'conciliado' },
  falta_en_b: { nombre: 'Falta en la fuente B', estado: 'pendiente' },
  falta_en_a: { nombre: 'Falta en la fuente A', estado: 'pendiente' },
  monto: { nombre: 'Monto distinto', estado: 'diferencia' },
  fecha: { nombre: 'Fecha distinta', estado: 'diferencia' },
  monto_y_fecha: { nombre: 'Monto y fecha distintos', estado: 'diferencia' },
  identificador: { nombre: 'Identificador distinto', estado: 'diferencia' },
  dato_invalido: { nombre: 'Dato ilegible', estado: 'diferencia' },
  duplicado: { nombre: 'Registro duplicado', estado: 'duplicado' },
}

export const CAUSAS: Record<LineaPuente['clave'], string> = {
  falta_en_b: 'Está en A y falta en B',
  falta_en_a: 'Está en B y falta en A',
  diferencia: 'Montos distintos',
  duplicado: 'Registros duplicados',
  tolerancia: 'Diferencias dentro de la tolerancia',
}
