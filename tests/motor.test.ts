import { describe, expect, it } from 'vitest'
import { conciliar, puente, resumir } from '../src/lib/motor'
import { OPCIONES_INICIALES, type Opciones, type Registro } from '../src/lib/tipos'

let fila = 1
const reg = (id: string, monto: number | null, fecha: string | null = '2026-09-10'): Registro => ({
  fila: ++fila, id, monto: monto === null ? null : Math.round(monto * 100), fecha,
  ...(monto === null || fecha === null ? { original: { monto: 'abc', fecha: '31/02/2026' } } : {}),
})
const correr = (a: Registro[], b: Registro[], op: Partial<Opciones> = {}) => conciliar(a, b, { ...OPCIONES_INICIALES, ...op })
const estados = (r: ReturnType<typeof correr>) => r.map((x) => `${x.estado}/${x.tipo}`).sort()

describe('coincidencias', () => {
  it('concilia registros con el mismo identificador, fecha y monto', () => {
    const r = correr([reg('P1', 100)], [reg('P1', 100)])
    expect(estados(r)).toEqual(['conciliado/ninguna'])
    expect(r[0]).toMatchObject({ metodo: 'identificador', difMonto: 0, difDias: 0 })
  })
  it('no distingue mayúsculas ni espacios en el identificador', () => {
    expect(estados(correr([reg('fac-1 ', 5)], [reg(' FAC-1', 5)]))).toEqual(['conciliado/ninguna'])
  })
  it('ignora guiones y ceros a la izquierda solo si se activa la opción', () => {
    const a = () => [reg('FAC-0012', 5, '2026-01-01')]
    const b = () => [reg('fac12', 5, '2026-01-01')]
    expect(estados(correr(a(), b()))).toEqual(['diferencia/identificador'])
    expect(estados(correr(a(), b(), { idFlexible: true }))).toEqual(['conciliado/ninguna'])
  })
})

describe('registros ausentes', () => {
  it('indica en qué fuente falta cada registro', () => {
    const r = correr([reg('P1', 10), reg('P2', 20)], [reg('P2', 20), reg('P3', 30)])
    expect(estados(r)).toEqual(['conciliado/ninguna', 'pendiente/falta_en_a', 'pendiente/falta_en_b'])
    expect(r.find((x) => x.tipo === 'falta_en_b')?.a?.id).toBe('P1')
    expect(r.find((x) => x.tipo === 'falta_en_a')?.b?.id).toBe('P3')
  })
  it('funciona cuando una fuente no tiene registros', () => {
    expect(estados(correr([reg('P1', 1)], []))).toEqual(['pendiente/falta_en_b'])
  })
})

describe('diferencias', () => {
  it('detecta montos distintos y no los da por conciliados', () => {
    const [r] = correr([reg('P1', 100)], [reg('P1', 99.99)])
    expect(r).toMatchObject({ estado: 'diferencia', tipo: 'monto', difMonto: 1 })
    expect(r.motivo).toContain('100.00')
    expect(r.motivo).toContain('99.99')
  })
  it('detecta fechas distintas', () => {
    const [r] = correr([reg('P1', 1, '2026-02-27')], [reg('P1', 1, '2026-03-02')])
    expect(r).toMatchObject({ estado: 'diferencia', tipo: 'fecha', difDias: 3 })
  })
  it('detecta monto y fecha distintos a la vez', () => {
    expect(estados(correr([reg('P1', 1)], [reg('P1', 2, '2026-09-11')]))).toEqual(['diferencia/monto_y_fecha'])
  })
  it('acepta diferencias dentro de la tolerancia y las menciona', () => {
    const [r] = correr([reg('P1', 100)], [reg('P1', 100.05, '2026-09-11')], { toleranciaMonto: 0.05, toleranciaDias: 1 })
    expect(r.estado).toBe('conciliado')
    expect(r.motivo).toContain('tolerancia')
  })
  it('rechaza diferencias que superan la tolerancia', () => {
    expect(correr([reg('P1', 100)], [reg('P1', 100.06)], { toleranciaMonto: 0.05 })[0].tipo).toBe('monto')
  })
  it('no concilia un registro con datos ilegibles', () => {
    const [r] = correr([reg('P1', null)], [reg('P1', 100)])
    expect(r).toMatchObject({ estado: 'diferencia', tipo: 'dato_invalido' })
    expect(r.motivo).toContain('abc')
  })
})

describe('duplicados', () => {
  it('concilia uno y marca la copia sobrante', () => {
    const r = correr([reg('P1', 10), reg('P1', 10)], [reg('P1', 10)])
    expect(estados(r)).toEqual(['conciliado/ninguna', 'duplicado/duplicado'])
  })
  it('detecta duplicados en la fuente B', () => {
    const d = correr([reg('P1', 10)], [reg('P1', 10), reg('P1', 10), reg('P1', 10)]).filter((x) => x.estado === 'duplicado')
    expect(d).toHaveLength(2)
    expect(d.every((x) => x.b && !x.a)).toBe(true)
  })
  it('empareja primero la copia que coincide, sin importar el orden', () => {
    const r = correr([reg('P1', 99), reg('P1', 10)], [reg('P1', 10)])
    expect(r.find((x) => x.estado === 'conciliado')?.a?.monto).toBe(1000)
    expect(r.find((x) => x.estado === 'duplicado')?.a?.monto).toBe(9900)
  })
  it('marca la copia idéntica que se repite en ambas fuentes', () => {
    expect(estados(correr([reg('P1', 10), reg('P1', 10)], [reg('P1', 10), reg('P1', 10)])))
      .toEqual(['conciliado/ninguna', 'duplicado/duplicado'])
  })
  it('no confunde con duplicados los pagos parciales presentes en ambas fuentes', () => {
    const r = correr([reg('P1', 50), reg('P1', 70)], [reg('P1', 70), reg('P1', 50)])
    expect(estados(r)).toEqual(['conciliado/ninguna', 'conciliado/ninguna'])
    expect(r[0].motivo).toContain('más de una vez')
  })
  it('separa el pendiente del duplicado si el identificador falta en la otra fuente', () => {
    expect(estados(correr([reg('P1', 10), reg('P1', 10)], []))).toEqual(['duplicado/duplicado', 'pendiente/falta_en_b'])
  })
})

describe('cruce por fecha y monto', () => {
  it('concilia registros sin identificador e informa el método', () => {
    const [r] = correr([reg('P1', 10)], [reg('', 10)])
    expect(r).toMatchObject({ estado: 'conciliado', metodo: 'campos' })
    expect(r.motivo).toContain('no tiene identificador')
  })
  it('pide confirmar cuando los identificadores existen y son distintos', () => {
    expect(correr([reg('P1', 10)], [reg('X9', 10)])[0]).toMatchObject({ estado: 'diferencia', tipo: 'identificador' })
  })
  it('se puede desactivar', () => {
    expect(estados(correr([reg('P1', 10)], [reg('', 10)], { cruzarPorCampos: false })))
      .toEqual(['pendiente/falta_en_a', 'pendiente/falta_en_b'])
  })
  it('no adivina cuando hay varias parejas posibles', () => {
    const r = correr([reg('P1', 10), reg('P2', 10)], [reg('', 10)])
    expect(r.every((x) => x.estado === 'pendiente')).toBe(true)
    expect(r[0].motivo).toContain('revísalos a mano')
  })
  it('funciona sin ninguna columna de identificador', () => {
    const r = correr([reg('', 10), reg('', 10), reg('', 20)], [reg('', 10), reg('', 20)])
    expect(estados(r)).toEqual(['conciliado/ninguna', 'conciliado/ninguna', 'pendiente/falta_en_b'])
  })
  it('usa la tolerancia de días si la pareja es única', () => {
    const a = () => [reg('', 10, '2026-09-10')]
    expect(estados(correr(a(), [reg('', 10, '2026-09-12')], { toleranciaDias: 2 }))).toEqual(['conciliado/ninguna'])
    expect(correr(a(), [reg('', 10, '2026-09-12'), reg('', 10, '2026-09-09')], { toleranciaDias: 2 })
      .every((x) => x.estado === 'pendiente')).toBe(true)
  })
  it('nunca cruza registros ilegibles por campos', () => {
    expect(correr([reg('', null, null)], [reg('', null, null)]).every((x) => x.estado === 'pendiente')).toBe(true)
  })
})

describe('integridad e indicadores', () => {
  // Datos aleatorios con identificadores vacíos, repetidos y valores ilegibles.
  const lote = (semilla: number) => {
    let s = semilla
    const azar = (n: number) => (s = (s * 1103515245 + 12345) % 2147483648) % n
    return Array.from({ length: 80 }, () =>
      reg(azar(5) ? `P${azar(40)}` : '', azar(15) ? azar(6) * 10 : null, azar(20) ? `2026-09-0${1 + azar(6)}` : null))
  }
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('cada registro aparece exactamente una vez (lote %i)', (n) => {
    const a = lote(n)
    const b = lote(n + 100)
    const r = correr(a, b, { toleranciaDias: n % 3 })
    expect(r.flatMap((x) => (x.a ? [x.a] : [])).sort((x, y) => x.fila - y.fila)).toEqual(a)
    expect(r.flatMap((x) => (x.b ? [x.b] : [])).sort((x, y) => x.fila - y.fila)).toEqual(b)

    const s = resumir(r)
    expect(s.conciliadas + s.pendientes + s.diferencias + s.duplicados).toBe(s.total)
    expect(s.totalA + puente(r).reduce((t, l) => t + l.importe, 0)).toBe(s.totalB)
    for (const x of r) expect(x.motivo).not.toBe('')
  })
  it('calcula el porcentaje sobre el total de transacciones', () => {
    const s = resumir(correr([reg('1', 1), reg('2', 2), reg('3', 3)], [reg('1', 1), reg('2', 5), reg('4', 9)]))
    expect(s).toMatchObject({ registrosA: 3, registrosB: 3, total: 4, conciliadas: 1, diferencias: 1, pendientes: 2, porcentaje: 25 })
  })
  it('no divide entre cero', () => expect(resumir([]).porcentaje).toBe(0))
  it('procesa 50 000 registros por fuente en un tiempo razonable, incluso con un solo identificador', () => {
    const muchos = () => Array.from({ length: 50_000 }, (_, i) => reg('MISMO', i % 900))
    const t = performance.now()
    correr(muchos(), muchos())
    expect(performance.now() - t).toBeLessThan(5000)
  })
})
