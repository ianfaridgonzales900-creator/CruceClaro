import { interpretarCSV, sugerirMapeo } from './csv'
import { conciliar, prepararRegistros, resumir, revisarDatos } from './motor'
import { OPCIONES_INICIALES, type Analisis, type ArchivoCSV, type Mapeo, type Opciones } from './tipos'

export interface Fuente {
  archivo: ArchivoCSV
  mapeo: Mapeo
}

export function analizar(a: Fuente, b: Fuente, opciones: Opciones, esEjemplo = false): Analisis {
  const regA = prepararRegistros(a.archivo, a.mapeo)
  const regB = prepararRegistros(b.archivo, b.mapeo)
  const resultados = conciliar(regA, regB, opciones)
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    creado: new Date().toISOString(),
    esEjemplo,
    nombreA: a.archivo.nombre,
    nombreB: b.archivo.nombre,
    opciones,
    resumen: resumir(resultados),
    avisos: revisarDatos(regA, regB),
    resultados,
  }
}

export const EJEMPLOS = ['ventas_sistema.csv', 'movimientos_banco.csv'] as const

/** Pasa los CSV de ejemplo por el mismo motor que usan los archivos propios. */
export async function analizarEjemplo(): Promise<Analisis> {
  const [a, b] = await Promise.all(EJEMPLOS.map(async (nombre) => {
    const respuesta = await fetch(`${import.meta.env.BASE_URL}ejemplos/${nombre}`)
    if (!respuesta.ok) throw new Error('No se pudieron cargar los archivos de ejemplo. Recarga la página e inténtalo otra vez.')
    const archivo = interpretarCSV(await respuesta.text(), nombre)
    return { archivo, mapeo: sugerirMapeo(archivo.columnas) }
  }))
  return analizar(a, b, OPCIONES_INICIALES, true)
}
