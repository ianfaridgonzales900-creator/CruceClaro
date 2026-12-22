const numero = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const entero = new Intl.NumberFormat('en-US')

/** Centésimas a texto: 123450 → «1,234.50». */
export const fmtMonto = (c: number | null | undefined) => (c === null || c === undefined ? '—' : numero.format(c / 100))
export const fmtEntero = (n: number) => entero.format(n)
/** Nunca muestra 100 % si queda algo sin conciliar. */
export const fmtPorcentaje = (p: number) => `${(p < 100 ? Math.min(p, 99.9) : 100).toFixed(1).replace(/\.0$/, '')} %`
export const fmtFecha = (iso: string | null | undefined) => (iso ? iso.split('-').reverse().join('/') : '—')
export const fmtMomento = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const plural = (n: number, uno: string, varios: string) => `${fmtEntero(n)} ${n === 1 ? uno : varios}`
