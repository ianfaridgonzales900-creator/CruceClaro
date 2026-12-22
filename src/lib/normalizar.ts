import type { FormatoFecha, SeparadorDecimal } from './tipos'

/* ---------- Montos ---------- */

const MONEDAS = /(S\/\.?|US\$|R\$|[$€£]|\b(?:PEN|USD|EUR|MXN|COP|CLP|ARS|BRL|BOB|UYU|GBP)\b)/gi

interface PartesMonto {
  numero: string
  negativo: boolean
}

/** Separa signo y moneda. Devuelve null si queda algo que no es un número. */
function partesMonto(texto: string): PartesMonto | null {
  let t = texto.replace(MONEDAS, ' ').replace(/[\s\u00a0\u202f']/g, '').replace(/−/g, '-')
  let negativo = false
  if (/^\(.*\)$/.test(t)) {
    negativo = true
    t = t.slice(1, -1)
  }
  if (/^-/.test(t) || /-$/.test(t)) {
    negativo = !negativo || /^\(/.test(texto.trim())
    t = t.replace(/^-|-$/, '')
  }
  t = t.replace(/^\+/, '')
  return /^[\d.,]*\d[\d.,]*$/.test(t) ? { numero: t, negativo } : null
}

/**
 * Deduce el separador decimal mirando toda la columna. Un valor como «1,234»
 * es ambiguo por sí solo; los demás valores suelen resolver la duda.
 */
export function detectarDecimal(valores: string[]): SeparadorDecimal {
  let punto = 0
  let coma = 0
  for (const v of valores) {
    const p = partesMonto(v)
    if (!p) continue
    const ultimoPunto = p.numero.lastIndexOf('.')
    const ultimaComa = p.numero.lastIndexOf(',')
    if (ultimoPunto >= 0 && ultimaComa >= 0) {
      if (ultimoPunto > ultimaComa) punto++
      else coma++
      continue
    }
    const pos = Math.max(ultimoPunto, ultimaComa)
    if (pos < 0) continue
    const sep = p.numero[pos]
    const repetido = p.numero.indexOf(sep) !== pos
    const decimales = p.numero.length - pos - 1
    if (repetido) {
      // «1.234.567»: el separador que se repite es el de miles.
      if (sep === '.') coma++
      else punto++
    } else if (decimales !== 3) {
      if (sep === '.') punto++
      else coma++
    }
  }
  return coma > punto ? ',' : '.'
}

/** Convierte un monto a centésimas. Devuelve null si no cumple el formato. */
export function leerMonto(texto: string, decimal: SeparadorDecimal): number | null {
  const p = partesMonto(texto)
  if (!p) return null
  const patron =
    decimal === '.' ? /^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/ : /^(\d+|\d{1,3}(\.\d{3})+)?(,\d*)?$/
  if (!patron.test(p.numero)) return null
  const miles = decimal === '.' ? /,/g : /\./g
  const limpio = p.numero.replace(miles, '').replace(',', '.')
  const centesimas = Math.round(Number(`${limpio}e2`))
  if (!Number.isSafeInteger(centesimas)) return null
  return p.negativo && centesimas !== 0 ? -centesimas : centesimas
}

/* ---------- Fechas ---------- */

const MESES: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, set: 9, sep: 9, oct: 10, nov: 11, dic: 12, dec: 12,
}

const NUMERICA = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})(?:[T\s,].*)?$/
const ISO = /^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})(?:[T\s,].*)?$/
const COMPACTA = /^((?:19|20)\d{2})(\d{2})(\d{2})$/
const CON_MES = /^(\d{1,2})[\s/.\-]+(?:de\s+)?([a-záéíóú]{3,})\.?[\s/.\-]+(?:de\s+)?(\d{4}|\d{2})(?:[\s,].*)?$/i

function armarFecha(a: number, m: number, d: number): string | null {
  const anio = a < 100 ? 2000 + a : a
  const f = new Date(Date.UTC(anio, m - 1, d))
  if (f.getUTCFullYear() !== anio || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null
  return `${anio}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** Deduce el orden día/mes. `ambiguo` indica que ningún valor lo confirma. */
export function detectarFormatoFecha(valores: string[]): { formato: FormatoFecha; ambiguo: boolean } {
  let dmy = 0
  let mdy = 0
  let numericas = 0
  let iso = 0
  for (const v of valores) {
    const t = v.trim()
    if (ISO.test(t) || COMPACTA.test(t)) {
      iso++
      continue
    }
    const m = NUMERICA.exec(t)
    if (!m) continue
    numericas++
    if (Number(m[1]) > 12) dmy++
    if (Number(m[2]) > 12) mdy++
  }
  if (iso > 0 && iso >= numericas) return { formato: 'ymd', ambiguo: false }
  return { formato: mdy > dmy ? 'mdy' : 'dmy', ambiguo: numericas > 0 && dmy === 0 && mdy === 0 }
}

/** Convierte una fecha a AAAA-MM-DD, sin hora. Devuelve null si no existe. */
export function leerFecha(texto: string, formato: FormatoFecha): string | null {
  const t = texto.trim()
  const iso = ISO.exec(t) ?? COMPACTA.exec(t)
  if (iso) return armarFecha(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const num = NUMERICA.exec(t)
  if (num) {
    const [x, y, anio] = [Number(num[1]), Number(num[2]), Number(num[3])]
    return formato === 'mdy' ? armarFecha(anio, x, y) : armarFecha(anio, y, x)
  }
  const nom = CON_MES.exec(t)
  if (nom) {
    const mes = MESES[nom[2].slice(0, 3).toLowerCase()]
    return mes ? armarFecha(Number(nom[3]), mes, Number(nom[1])) : null
  }
  return null
}

/** Días de `b` respecto de `a`. */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)
}

/* ---------- Identificadores ---------- */

/** Clave de comparación: no distingue mayúsculas ni espacios sobrantes. */
export function claveId(id: string, flexible: boolean): string {
  const base = id.trim().replace(/\s+/g, ' ').toUpperCase()
  if (!flexible) return base
  const compacta = base.replace(/[^\p{L}\p{N}]/gu, '')
  // Quita los ceros a la izquierda de cada tramo numérico: «FAC-0012» = «fac12».
  return compacta.replace(/(^|\p{L})0+(?=\d)/gu, '$1')
}
