import { readFileSync } from 'node:fs'
import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import { analizar } from '../src/lib/analizar'
import { decodificar, interpretarCSV, leerArchivo, sugerirMapeo } from '../src/lib/csv'
import { resultadosACSV } from '../src/lib/exportar'
import { filtrar, SIN_FILTROS } from '../src/lib/filtros'
import { detectarDecimal, detectarFormatoFecha, leerFecha, leerMonto } from '../src/lib/normalizar'
import { OPCIONES_INICIALES } from '../src/lib/tipos'

describe('montos', () => {
  it.each([
    ['1,234.50', '.', 123450], ['1.234,50', ',', 123450], ['S/ 120.5', '.', 12050], ['S/. 1,000', '.', 100000],
    ['(45.10)', '.', -4510], ['-45.10', '.', -4510], ['45.10-', '.', -4510], ['US$ 3', '.', 300], ['1.005', '.', 101], ['0', '.', 0],
  ] as const)('lee %s', (t, d, esperado) => expect(leerMonto(t, d)).toBe(esperado))
  it.each(['', 'abc', '12a', '120,50', '1.2.3', 'PAG-1001', '-'])('rechaza «%s» con punto decimal', (t) => expect(leerMonto(t, '.')).toBeNull())
  it('deduce el separador a partir de toda la columna', () => {
    expect(detectarDecimal(['1,234', '15.50'])).toBe('.')
    expect(detectarDecimal(['1.234', '15,5'])).toBe(',')
    expect(detectarDecimal(['1.234.567'])).toBe(',')
  })
})

describe('fechas', () => {
  it.each([
    ['05/09/2026', 'dmy', '2026-09-05'], ['05/09/2026', 'mdy', '2026-05-09'], ['2026-09-05T23:59:00Z', 'dmy', '2026-09-05'],
    ['20260905', 'ymd', '2026-09-05'], ['5-set-26', 'dmy', '2026-09-05'], ['5 de septiembre de 2026', 'dmy', '2026-09-05'],
    ['5/9/26 14:30', 'dmy', '2026-09-05'],
  ] as const)('lee %s como %s', (t, f, esperado) => expect(leerFecha(t, f)).toBe(esperado))
  it.each(['31/02/2026', '2026-13-01', '', 'ayer'])('rechaza «%s»', (t) => expect(leerFecha(t, 'dmy')).toBeNull())
  it('deduce el orden y avisa si es ambiguo', () => {
    expect(detectarFormatoFecha(['01/02/2026', '25/02/2026'])).toEqual({ formato: 'dmy', ambiguo: false })
    expect(detectarFormatoFecha(['01/02/2026', '02/25/2026'])).toEqual({ formato: 'mdy', ambiguo: false })
    expect(detectarFormatoFecha(['01/02/2026'])).toEqual({ formato: 'dmy', ambiguo: true })
  })
})

describe('archivos CSV', () => {
  it('lee columnas, comillas y número de fila real', () => {
    const c = interpretarCSV('\uFEFFid;fecha;monto\n1;"a;b";3\n\n2;x;4\n', 'x.csv')
    expect(c.columnas).toEqual(['id', 'fecha', 'monto'])
    expect(c.filas).toEqual([
      { fila: 2, valores: { id: '1', fecha: 'a;b', monto: '3' } },
      { fila: 4, valores: { id: '2', fecha: 'x', monto: '4' } },
    ])
  })
  it('distingue columnas repetidas o sin nombre', () => {
    expect(interpretarCSV('a,a,\n1,2,3', 'x.csv').columnas).toEqual(['a', 'a (2)', 'Columna 3'])
  })
  it.each([['', 'vacío'], ['  \n ', 'vacío'], ['id,monto\n', 'ningún registro'], ['hola\nmundo', 'una columna'], ['a,b\0', 'no es texto']])(
    'rechaza un archivo inválido (%j)', (t, mensaje) => expect(() => interpretarCSV(t, 'x.csv')).toThrow(mensaje))
  it('explica qué hacer con un archivo de Excel', async () => {
    await expect(leerArchivo(new File(['PK'], 'pagos.xlsx'))).rejects.toThrow('guárdalo como CSV')
    await expect(leerArchivo(new File(['x'], 'foto.png'))).rejects.toThrow('.csv')
  })
  it('avisa de filas irregulares', () => expect(interpretarCSV('a,b\n1,2,3\n1,2', 'x.csv').avisos).toHaveLength(1))
  it('lee acentos en Windows-1252', () => {
    expect(decodificar(new Uint8Array([0x43, 0xf3, 0x64]).buffer)).toBe('Cód')
  })
  it('sugiere las columnas por su nombre', () => {
    expect(sugerirMapeo(['Fecha operación', 'Referencia', 'Medio', 'Monto abonado']))
      .toMatchObject({ id: 'Referencia', fecha: 'Fecha operación', monto: 'Monto abonado' })
    expect(sugerirMapeo(['Código de pago', 'Fecha', 'Importe'])).toMatchObject({ id: 'Código de pago', monto: 'Importe' })
    expect(sugerirMapeo(['Fecha', 'Nro operación', 'Abono'])).toMatchObject({ id: 'Nro operación', monto: 'Abono' })
    expect(sugerirMapeo(['x', 'y'])).toMatchObject({ id: null, fecha: '', monto: '' })
  })
})

describe('datos de ejemplo, filtros y exportación', () => {
  const fuente = (n: string) => {
    const archivo = interpretarCSV(readFileSync(`public/ejemplos/${n}`, 'utf8'), n)
    return { archivo, mapeo: sugerirMapeo(archivo.columnas) }
  }
  const { resultados, resumen } = analizar(fuente('ventas_sistema.csv'), fuente('movimientos_banco.csv'), OPCIONES_INICIALES)
  const contar = (tipo: string) => resultados.filter((r) => r.tipo === tipo).length

  it('encuentra exactamente las inconsistencias sembradas', () => {
    expect({
      faltaB: contar('falta_en_b'), faltaA: contar('falta_en_a'), monto: contar('monto'), fecha: contar('fecha'),
      ambos: contar('monto_y_fecha'), id: contar('identificador'), dup: contar('duplicado'), invalido: contar('dato_invalido'),
      porCampos: resultados.filter((r) => r.estado === 'conciliado' && r.metodo === 'campos').length,
    }).toEqual({ faltaB: 9, faltaA: 6, monto: 7, fecha: 6, ambos: 2, id: 1, dup: 7, invalido: 0, porCampos: 2 })
    expect(resumen).toMatchObject({ registrosA: 165, registrosB: 163, total: 175, conciliadas: 137 })
  })
  it('filtra por estado, tipo, fecha, monto y texto', () => {
    expect(filtrar(resultados, { ...SIN_FILTROS, estado: 'pendiente' })).toHaveLength(15)
    expect(filtrar(resultados, { ...SIN_FILTROS, tipo: 'fecha' })).toHaveLength(6)
    expect(filtrar(resultados, { ...SIN_FILTROS, texto: 'pag-1024' })).toHaveLength(2)
    const f = filtrar(resultados, { ...SIN_FILTROS, desde: '2026-10-01', hasta: '2026-10-31', min: '100', max: '200' })
    expect(f.length).toBeGreaterThan(0)
    for (const r of f) {
      expect([r.a, r.b].some((l) => l && l.fecha! >= '2026-10-01' && l.fecha! <= '2026-10-31')).toBe(true)
      expect([r.a, r.b].some((l) => l && l.monto! >= 10000 && l.monto! <= 20000)).toBe(true)
    }
  })
  it('exporta todas las filas con las columnas del reporte', () => {
    const { data, meta } = Papa.parse<Record<string, string>>(resultadosACSV(resultados), { header: true })
    expect(data).toHaveLength(175)
    expect(meta.fields).toEqual(expect.arrayContaining(['Identificador', 'Monto fuente A', 'Monto fuente B',
      'Fecha fuente A', 'Fecha fuente B', 'Estado de conciliación', 'Motivo']))
    expect(data.reduce((t, f) => t + Math.round(Number(f['Monto fuente A']) * 100), 0)).toBe(resumen.totalA)
  })
  it('neutraliza fórmulas al exportar', () => {
    const r = { ...resultados[0], a: { ...resultados[0].a!, id: '=1+1' } }
    expect(resultadosACSV([r])).toContain("'=1+1")
  })
})
