import { claveId, detectarDecimal, detectarFormatoFecha, diasEntre, leerFecha, leerMonto } from './normalizar'
import { fmtFecha, fmtMonto } from './formato'
import type {
  ArchivoCSV, Estado, Mapeo, Metodo, Opciones, Registro, Resultado, Resumen, TipoInconsistencia,
} from './tipos'

/** Interpreta las columnas elegidas de un archivo. */
export function prepararRegistros(archivo: ArchivoCSV, mapeo: Mapeo): Registro[] {
  const columna = (c: string) => archivo.filas.map((f) => f.valores[c] ?? '')
  const decimal = mapeo.decimal === 'auto' ? detectarDecimal(columna(mapeo.monto)) : mapeo.decimal
  const formato =
    mapeo.formatoFecha === 'auto' ? detectarFormatoFecha(columna(mapeo.fecha)).formato : mapeo.formatoFecha

  return archivo.filas.map(({ fila, valores }) => {
    const textoMonto = valores[mapeo.monto] ?? ''
    const textoFecha = valores[mapeo.fecha] ?? ''
    const monto = leerMonto(textoMonto, decimal)
    const fecha = leerFecha(textoFecha, formato)
    const registro: Registro = { fila, id: mapeo.id ? (valores[mapeo.id] ?? '').trim() : '', monto, fecha }
    if (monto === null || fecha === null) registro.original = { monto: textoMonto, fecha: textoFecha }
    return registro
  })
}

type Pendiente = Omit<Resultado, 'n'>
type Fuente = 'A' | 'B'

const otra = (f: Fuente): Fuente => (f === 'A' ? 'B' : 'A')
const dias = (n: number) => (n === 1 ? '1 día' : `${n} días`)
const huella = (r: Registro) => `${r.monto}|${r.fecha}`
const legible = (r: Registro) => r.monto !== null && r.fecha !== null

function agrupar<T>(lista: T[], clave: (x: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>()
  for (const x of lista) {
    const k = clave(x)
    const grupo = mapa.get(k)
    if (grupo) grupo.push(x)
    else mapa.set(k, [x])
  }
  return mapa
}

function camposIlegibles(r: Registro, fuente: Fuente): string[] {
  const textos: string[] = []
  const mostrar = (v: string | undefined) => (v ? `«${v}»` : 'vacío')
  if (r.monto === null) textos.push(`monto ${mostrar(r.original?.monto)} en la fuente ${fuente}`)
  if (r.fecha === null) textos.push(`fecha ${mostrar(r.original?.fecha)} en la fuente ${fuente}`)
  return textos
}

/** Compara dos registros ya emparejados y explica el resultado. */
function compararPar(a: Registro, b: Registro, metodo: Metodo, op: Opciones, nota = ''): Pendiente {
  const difMonto = a.monto !== null && b.monto !== null ? a.monto - b.monto : null
  const difDias = a.fecha !== null && b.fecha !== null ? diasEntre(a.fecha, b.fecha) : null
  const crear = (estado: Estado, tipo: TipoInconsistencia, motivo: string): Pendiente => ({
    estado, tipo, metodo, motivo: motivo + nota, a, b, difMonto, difDias,
  })

  const via = metodo === 'identificador' ? 'Mismo identificador' : 'Misma fecha y monto'

  if (difMonto === null || difDias === null) {
    const detalle = [...camposIlegibles(a, 'A'), ...camposIlegibles(b, 'B')].join(' y ')
    return crear('diferencia', 'dato_invalido', `${via}, pero no se pudo comparar: ${detalle}.`)
  }

  const textoMonto = `A registra ${fmtMonto(a.monto)} y B ${fmtMonto(b.monto)} (diferencia de ${fmtMonto(Math.abs(difMonto))})`
  const textoFecha = `B tiene fecha ${dias(Math.abs(difDias))} ${difDias > 0 ? 'después' : 'antes'} que A (${fmtFecha(a.fecha)} y ${fmtFecha(b.fecha)})`
  const montoFuera = Math.abs(difMonto) > Math.round(op.toleranciaMonto * 100)
  const fechaFuera = Math.abs(difDias) > op.toleranciaDias

  if (montoFuera && fechaFuera) return crear('diferencia', 'monto_y_fecha', `${via}, pero ${textoMonto}; además, ${textoFecha}.`)
  if (montoFuera) return crear('diferencia', 'monto', `${via}, pero ${textoMonto}.`)
  if (fechaFuera) return crear('diferencia', 'fecha', `${via}, pero ${textoFecha}.`)

  const aceptado: string[] = []
  if (difMonto !== 0) aceptado.push(textoMonto)
  if (difDias !== 0) aceptado.push(textoFecha)
  const tolerancia = aceptado.length ? ` Dentro de la tolerancia: ${aceptado.join('; ')}.` : ''

  if (metodo === 'identificador') {
    const base = aceptado.length ? 'Mismo identificador.' : 'Coinciden identificador, fecha y monto.'
    return crear('conciliado', 'ninguna', base + tolerancia)
  }

  const viaCampos = difDias === 0 ? 'Coinciden fecha y monto' : 'Coincide el monto'
  if (a.id && b.id) {
    return crear('diferencia', 'identificador',
      `${viaCampos}, pero el identificador es distinto: «${a.id}» en A y «${b.id}» en B. Confirma si es el mismo pago.${tolerancia}`)
  }
  const sinId = !a.id && !b.id ? 'ningún registro tiene identificador' : `el registro de ${a.id ? 'B' : 'A'} no tiene identificador`
  return crear('conciliado', 'ninguna', `${viaCampos}; ${sinId}, así que se cruzó por esos campos.${tolerancia}`)
}

function suelto(r: Registro, fuente: Fuente, estado: Estado, tipo: TipoInconsistencia, motivo: string): Pendiente {
  return {
    estado, tipo, metodo: null, motivo,
    a: fuente === 'A' ? r : null, b: fuente === 'B' ? r : null, difMonto: null, difDias: null,
  }
}

function sinPar(r: Registro, fuente: Fuente, motivo?: string): Pendiente {
  const falta = otra(fuente)
  const base = motivo ?? (r.id
    ? `El identificador «${r.id}» está en la fuente ${fuente}, pero no en la fuente ${falta}.`
    : `Registro sin identificador en la fuente ${fuente}; no hay uno equivalente en la fuente ${falta}.`)
  const ilegibles = camposIlegibles(r, fuente)
  const extra = ilegibles.length ? ` Además, no se pudo leer: ${ilegibles.join(' y ')}.` : ''
  return suelto(r, fuente, 'pendiente', falta === 'A' ? 'falta_en_a' : 'falta_en_b', base + extra)
}

function repetido(r: Registro, referencia: Registro, fuente: Fuente): Pendiente {
  const iguales = huella(r) === huella(referencia)
  const detalle = iguales
    ? `con la misma fecha y monto que la fila ${referencia.fila}`
    : `con fecha o monto distintos a los de la fila ${referencia.fila}`
  return suelto(r, fuente, 'duplicado', 'duplicado', `El identificador «${r.id}» se repite en la fuente ${fuente} (fila ${r.fila}), ${detalle}.`)
}

/**
 * Empareja registros que comparten identificador, de la mejor coincidencia a la
 * peor. Cada pasada usa índices, así que el costo es lineal aunque el
 * identificador se repita miles de veces.
 */
function emparejarGrupo(grupoA: Registro[], grupoB: Registro[]) {
  const pares: [Registro, Registro][] = []
  let restoA = grupoA
  let restoB = grupoB
  const criterios: ((r: Registro) => string)[] = [
    huella, (r) => String(r.monto), (r) => String(r.fecha), () => '',
  ]
  for (const criterio of criterios) {
    if (!restoA.length || !restoB.length) break
    const indice = agrupar(restoB, criterio)
    const usados = new Set<Registro>()
    const siguienteA: Registro[] = []
    const cursor = new Map<string, number>()
    for (const a of restoA) {
      const k = criterio(a)
      const i = cursor.get(k) ?? 0
      const b = indice.get(k)?.[i]
      if (b) {
        cursor.set(k, i + 1)
        usados.add(b)
        pares.push([a, b])
      } else siguienteA.push(a)
    }
    restoA = siguienteA
    restoB = restoB.filter((b) => !usados.has(b))
  }
  return { pares, restoA, restoB }
}

/**
 * Concilia dos listas de registros. Cada registro de entrada aparece
 * exactamente una vez en la salida.
 */
export function conciliar(registrosA: Registro[], registrosB: Registro[], op: Opciones): Resultado[] {
  const salida: Pendiente[] = []
  const clave = (r: Registro) => claveId(r.id, op.idFlexible)
  const gruposA = agrupar(registrosA, clave)
  const gruposB = agrupar(registrosB, clave)

  // Lo que no se cruza por identificador pasa a la búsqueda por fecha y monto.
  let libresA: Registro[] = [...(gruposA.get('') ?? [])]
  let libresB: Registro[] = [...(gruposB.get('') ?? [])]

  /* 1. Cruce por identificador y detección de duplicados */
  for (const k of new Set([...gruposA.keys(), ...gruposB.keys()])) {
    if (k === '') continue
    const enA = gruposA.get(k) ?? []
    const enB = gruposB.get(k) ?? []

    if (!enA.length || !enB.length) {
      const fuente: Fuente = enA.length ? 'A' : 'B'
      const [primero, ...resto] = enA.length ? enA : enB
      ;(fuente === 'A' ? libresA : libresB).push(primero)
      for (const r of resto) salida.push(repetido(r, primero, fuente))
      continue
    }

    const { pares, restoA, restoB } = emparejarGrupo(enA, enB)
    const vistos = new Map<string, Registro>()
    for (const [a, b] of pares) {
      const h = `${huella(a)}#${huella(b)}`
      const previo = vistos.get(h)
      if (previo) {
        salida.push({
          ...compararPar(a, b, 'identificador', op),
          estado: 'duplicado',
          tipo: 'duplicado',
          motivo: `El identificador «${a.id}» se repite en ambas fuentes con los mismos datos (filas ${a.fila} de A y ${b.fila} de B).`,
        })
        continue
      }
      vistos.set(h, a)
      const nota = pares.length > 1 ? ' El identificador se usa más de una vez en ambas fuentes, con datos distintos.' : ''
      salida.push(compararPar(a, b, 'identificador', op, nota))
    }
    for (const r of restoA) salida.push(repetido(r, pares[0][0], 'A'))
    for (const r of restoB) salida.push(repetido(r, pares[0][1], 'B'))
  }

  /* 2. Cruce por combinación de campos: fecha + monto */
  const motivos = new Map<Registro, string>()
  if (op.cruzarPorCampos) {
    const usados = new Set<Registro>()
    const unir = (a: Registro, b: Registro) => {
      usados.add(a).add(b)
      salida.push(compararPar(a, b, 'campos', op))
    }

    const porHuellaB = agrupar(libresB.filter(legible), huella)
    for (const [h, as] of agrupar(libresA.filter(legible), huella)) {
      const bs = porHuellaB.get(h)
      if (!bs) continue
      const aSinId = as.every((r) => !r.id)
      const bSinId = bs.every((r) => !r.id)
      const unico = as.length === 1 && bs.length === 1
      const equivalentes = (aSinId && bSinId) || ((aSinId || bSinId) && as.length === bs.length)
      if (unico || equivalentes) {
        const n = Math.min(as.length, bs.length)
        for (let i = 0; i < n; i++) unir(as[i], bs[i])
      }
      const explicar = (r: Registro, f: Fuente) => {
        if (usados.has(r)) return
        motivos.set(r, `Hay ${as.length} registros en A y ${bs.length} en B con fecha ${fmtFecha(r.fecha)} y monto ${fmtMonto(r.monto)}. ${
          equivalentes ? `Este sobra en la fuente ${f}.` : 'No se puede saber cuál corresponde a cuál; revísalos a mano.'}`)
      }
      as.forEach((r) => explicar(r, 'A'))
      bs.forEach((r) => explicar(r, 'B'))
    }

    // Mismo monto con fechas cercanas, solo si hay una única pareja posible.
    if (op.toleranciaDias > 0) {
      const disponibles = (l: Registro[]) => l.filter((r) => legible(r) && !usados.has(r) && !motivos.has(r))
      const as = agrupar(disponibles(libresA), (r) => String(r.monto))
      const bs = agrupar(disponibles(libresB), (r) => String(r.monto))
      for (const [monto, listaA] of as) {
        const listaB = bs.get(monto) ?? []
        const cercanos = (r: Registro, lista: Registro[]) =>
          lista.filter((x) => Math.abs(diasEntre(r.fecha!, x.fecha!)) <= op.toleranciaDias)
        const parejas = listaA.flatMap((a) => {
          const c = cercanos(a, listaB)
          return c.length === 1 && cercanos(c[0], listaA).length === 1 ? [[a, c[0]] as const] : []
        })
        for (const [a, b] of parejas) unir(a, b)
      }
    }
    libresA = libresA.filter((r) => !usados.has(r))
    libresB = libresB.filter((r) => !usados.has(r))
  }

  /* 3. Lo que queda está solo en una de las fuentes */
  for (const r of libresA) salida.push(sinPar(r, 'A', motivos.get(r)))
  for (const r of libresB) salida.push(sinPar(r, 'B', motivos.get(r)))

  const orden = (r: Pendiente) => r.a?.fecha ?? r.b?.fecha ?? '9999'
  const fila = (r: Pendiente) => r.a?.fila ?? r.b?.fila ?? 0
  return salida
    .sort((x, y) => (orden(x) < orden(y) ? -1 : orden(x) > orden(y) ? 1 : fila(x) - fila(y)))
    .map((r, i) => ({ n: i + 1, ...r }))
}

export function resumir(resultados: Resultado[]): Resumen {
  const cuenta: Record<Estado, number> = { conciliado: 0, pendiente: 0, diferencia: 0, duplicado: 0 }
  let registrosA = 0
  let registrosB = 0
  let totalA = 0
  let totalB = 0
  for (const r of resultados) {
    cuenta[r.estado]++
    if (r.a) registrosA++
    if (r.b) registrosB++
    totalA += r.a?.monto ?? 0
    totalB += r.b?.monto ?? 0
  }
  const total = resultados.length
  return {
    registrosA, registrosB, total,
    conciliadas: cuenta.conciliado,
    pendientes: cuenta.pendiente,
    diferencias: cuenta.diferencia,
    duplicados: cuenta.duplicado,
    porcentaje: total ? (cuenta.conciliado / total) * 100 : 0,
    totalA, totalB,
  }
}

/** Señales de que la configuración o los datos merecen una revisión. */
export function revisarDatos(a: Registro[], b: Registro[]): string[] {
  const avisos: string[] = []
  for (const [lista, fuente] of [[a, 'A'], [b, 'B']] as const) {
    const ilegibles = lista.filter((r) => !legible(r)).length
    if (ilegibles) avisos.push(`Fuente ${fuente}: ${ilegibles} de ${lista.length} registros tienen un monto o una fecha que no se pudo leer.`)
    const conId = lista.filter((r) => r.id)
    const distintos = new Set(conId.map((r) => r.id)).size
    if (conId.length >= 10 && distintos < conId.length * 0.6) {
      avisos.push(`Fuente ${fuente}: el identificador se repite en muchos registros. Comprueba que elegiste la columna correcta.`)
    }
  }
  return avisos
}

export interface LineaPuente {
  clave: 'falta_en_b' | 'falta_en_a' | 'diferencia' | 'duplicado' | 'tolerancia'
  /** Lo que se suma al total de A para llegar al total de B. */
  importe: number
  cantidad: number
}

/** Explica, causa por causa, por qué el total de A no es igual al de B. */
export function puente(resultados: Resultado[]): LineaPuente[] {
  const lineas: Record<LineaPuente['clave'], LineaPuente> = {
    falta_en_b: { clave: 'falta_en_b', importe: 0, cantidad: 0 },
    falta_en_a: { clave: 'falta_en_a', importe: 0, cantidad: 0 },
    diferencia: { clave: 'diferencia', importe: 0, cantidad: 0 },
    duplicado: { clave: 'duplicado', importe: 0, cantidad: 0 },
    tolerancia: { clave: 'tolerancia', importe: 0, cantidad: 0 },
  }
  for (const r of resultados) {
    const importe = (r.b?.monto ?? 0) - (r.a?.monto ?? 0)
    if (importe === 0) continue
    const clave = r.estado === 'conciliado' ? 'tolerancia'
      : r.estado === 'pendiente' ? (r.a ? 'falta_en_b' : 'falta_en_a')
      : r.estado
    lineas[clave].importe += importe
    lineas[clave].cantidad++
  }
  return Object.values(lineas).filter((l) => l.cantidad > 0)
}
