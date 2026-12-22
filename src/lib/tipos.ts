export type Estado = 'conciliado' | 'pendiente' | 'diferencia' | 'duplicado'

export type TipoInconsistencia =
  | 'ninguna'
  | 'falta_en_a'
  | 'falta_en_b'
  | 'monto'
  | 'fecha'
  | 'monto_y_fecha'
  | 'identificador'
  | 'duplicado'
  | 'dato_invalido'

export type Metodo = 'identificador' | 'campos'

export type FormatoFecha = 'dmy' | 'mdy' | 'ymd'
export type SeparadorDecimal = '.' | ','

/** Archivo CSV ya leído, sin interpretar todavía sus valores. */
export interface ArchivoCSV {
  nombre: string
  columnas: string[]
  /** `fila` es la posición en la hoja de cálculo: la cabecera es la fila 1. */
  filas: { fila: number; valores: Record<string, string> }[]
  avisos: string[]
}

export interface Mapeo {
  /** null cuando el archivo no tiene una columna de identificador. */
  id: string | null
  fecha: string
  monto: string
  formatoFecha: FormatoFecha | 'auto'
  decimal: SeparadorDecimal | 'auto'
}

export interface Opciones {
  /** Diferencia de monto aceptada, en unidades de la moneda. */
  toleranciaMonto: number
  /** Diferencia de fecha aceptada, en días. */
  toleranciaDias: number
  /** Buscar por fecha y monto lo que no se pudo cruzar por identificador. */
  cruzarPorCampos: boolean
  /** Ignorar guiones, espacios y ceros a la izquierda del identificador. */
  idFlexible: boolean
}

export interface Registro {
  fila: number
  id: string
  /** Monto en centésimas, para no arrastrar errores de coma flotante. */
  monto: number | null
  /** Fecha en formato AAAA-MM-DD. */
  fecha: string | null
  /** Texto original, solo cuando el monto o la fecha no se pudieron leer. */
  original?: { monto: string; fecha: string }
}

export interface Resultado {
  n: number
  estado: Estado
  tipo: TipoInconsistencia
  metodo: Metodo | null
  motivo: string
  a: Registro | null
  b: Registro | null
  /** Monto A − monto B, en centésimas. */
  difMonto: number | null
  /** Días de B respecto de A: positivo si B es posterior. */
  difDias: number | null
}

export interface Resumen {
  registrosA: number
  registrosB: number
  /** Una transacción es un par A–B, o un registro que quedó sin par. */
  total: number
  conciliadas: number
  pendientes: number
  duplicados: number
  diferencias: number
  /** Conciliadas ÷ total, entre 0 y 100. */
  porcentaje: number
  totalA: number
  totalB: number
}

export interface Analisis {
  id: string
  creado: string
  esEjemplo: boolean
  nombreA: string
  nombreB: string
  opciones: Opciones
  resumen: Resumen
  avisos: string[]
  resultados: Resultado[]
}

export const OPCIONES_INICIALES: Opciones = {
  toleranciaMonto: 0,
  toleranciaDias: 0,
  cruzarPorCampos: true,
  idFlexible: false,
}
