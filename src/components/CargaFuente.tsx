import { FileUp, RefreshCw } from 'lucide-react'
import { useId, useMemo, useState, type DragEvent } from 'react'
import type { Fuente } from '../lib/analizar'
import { ErrorArchivo, leerArchivo, sugerirMapeo } from '../lib/csv'
import { fmtFecha, fmtMonto, plural } from '../lib/formato'
import { prepararRegistros } from '../lib/motor'
import { detectarFormatoFecha } from '../lib/normalizar'
import type { Mapeo } from '../lib/tipos'

interface Props {
  letra: 'A' | 'B'
  ayuda: string
  fuente: Fuente | null
  onCambio: (f: Fuente | null) => void
}

export function CargaFuente({ letra, ayuda, fuente, onCambio }: Props) {
  const id = useId()
  const [error, setError] = useState('')
  const [encima, setEncima] = useState(false)

  const cargar = async (archivo: File | undefined) => {
    if (!archivo) return
    try {
      const leido = await leerArchivo(archivo)
      setError('')
      onCambio({ archivo: leido, mapeo: sugerirMapeo(leido.columnas) })
    } catch (e) {
      onCambio(null)
      setError(`${archivo.name}: ${e instanceof ErrorArchivo ? e.message : 'No se pudo leer el archivo. Comprueba que no esté abierto en otro programa.'}`)
    }
  }
  const soltar = (e: DragEvent) => {
    e.preventDefault()
    setEncima(false)
    void cargar(e.dataTransfer.files[0])
  }
  const selector = (
    <input id={id} type="file" accept=".csv,.txt,.tsv,text/csv" className="peer sr-only" aria-label={`Archivo de la fuente ${letra}`}
      onChange={(e) => { void cargar(e.target.files?.[0]); e.target.value = '' }} />
  )

  return (
    <section className="panel min-w-0 p-5" onDragOver={(e) => { e.preventDefault(); setEncima(true) }} onDragLeave={() => setEncima(false)} onDrop={soltar}>
      <h2 className="text-[17px] font-semibold">Fuente {letra}</h2>
      <p className="text-sm text-suave">{ayuda}</p>
      {error && <p role="alert" className="mt-4 rounded-md border border-alerta px-3 py-2 text-sm text-alerta">{error}</p>}
      {fuente ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 font-medium break-words">{fuente.archivo.nombre}
              <span className="block text-[13px] font-normal text-tenue">{plural(fuente.archivo.filas.length, 'registro', 'registros')}, {plural(fuente.archivo.columnas.length, 'columna', 'columnas')}</span>
            </p>
            <div>{selector}<label htmlFor={id} className="boton cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-turquesa"><RefreshCw size={16} aria-hidden />Cambiar archivo</label></div>
          </div>
          <Detalle fuente={fuente} onCambio={onCambio} letra={letra} />
        </>
      ) : (
        <div className="mt-4">
          {selector}
          <label htmlFor={id} className={`grid min-h-52 cursor-pointer content-center justify-items-center gap-1 rounded-lg border border-dashed px-4 text-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-turquesa hover:border-turquesa ${encima ? 'border-turquesa bg-alto' : 'border-borde'}`}>
            <FileUp size={26} className="mb-2 text-turquesa" aria-hidden />
            <span className="font-semibold">Elegir archivo CSV</span>
            <span className="text-sm text-suave">o arrástralo hasta aquí</span>
          </label>
        </div>
      )}
    </section>
  )
}

function Detalle({ fuente, onCambio, letra }: { fuente: Fuente; letra: string; onCambio: (f: Fuente) => void }) {
  const { archivo, mapeo } = fuente
  const cambiar = (m: Partial<Mapeo>) => onCambio({ archivo, mapeo: { ...mapeo, ...m } })
  const lectura = useMemo(() => {
    if (!mapeo.fecha || !mapeo.monto) return null
    const registros = prepararRegistros(archivo, mapeo)
    return {
      registros,
      fechas: registros.filter((r) => r.fecha === null).length,
      montos: registros.filter((r) => r.monto === null).length,
      ambiguo: mapeo.formatoFecha === 'auto' && detectarFormatoFecha(archivo.filas.map((f) => f.valores[mapeo.fecha])).ambiguo,
    }
  }, [archivo, mapeo])
  const opciones = archivo.columnas.map((c) => <option key={c} value={c}>{c}</option>)
  const papel = (c: string) => (c === mapeo.id ? 'Identificador' : c === mapeo.fecha ? 'Fecha' : c === mapeo.monto ? 'Monto' : '')

  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Campo nombre="Identificador">
          <select className="campo" aria-label={`Columna del identificador, fuente ${letra}`} value={mapeo.id ?? ''} onChange={(e) => cambiar({ id: e.target.value || null })}>
            <option value="">No tiene</option>{opciones}
          </select>
        </Campo>
        <Campo nombre="Fecha">
          <select className="campo" aria-label={`Columna de la fecha, fuente ${letra}`} value={mapeo.fecha} onChange={(e) => cambiar({ fecha: e.target.value })}>
            <option value="" disabled>Elige una columna</option>{opciones}
          </select>
        </Campo>
        <Campo nombre="Monto">
          <select className="campo" aria-label={`Columna del monto, fuente ${letra}`} value={mapeo.monto} onChange={(e) => cambiar({ monto: e.target.value })}>
            <option value="" disabled>Elige una columna</option>{opciones}
          </select>
        </Campo>
      </div>
      <details className="mt-3 text-sm">
        <summary className="w-fit py-1 text-suave hover:text-tinta">Formato de fechas y montos</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Campo nombre="Orden de la fecha">
            <select className="campo" value={mapeo.formatoFecha} onChange={(e) => cambiar({ formatoFecha: e.target.value as Mapeo['formatoFecha'] })}>
              <option value="auto">Detectar</option><option value="dmy">Día/mes/año</option><option value="mdy">Mes/día/año</option><option value="ymd">Año-mes-día</option>
            </select>
          </Campo>
          <Campo nombre="Separador decimal">
            <select className="campo" value={mapeo.decimal} onChange={(e) => cambiar({ decimal: e.target.value as Mapeo['decimal'] })}>
              <option value="auto">Detectar</option><option value=".">Punto (1,234.50)</option><option value=",">Coma (1.234,50)</option>
            </select>
          </Campo>
        </div>
      </details>

      {[...archivo.avisos,
        ...(lectura?.ambiguo ? ['Las fechas se leen como día/mes/año, pero también podrían ser mes/día/año. Si no es correcto, cambia el formato.'] : []),
        ...(lectura?.fechas ? [`No se pudo leer la fecha en ${plural(lectura.fechas, 'registro', 'registros')}.`] : []),
        ...(lectura?.montos ? [`No se pudo leer el monto en ${plural(lectura.montos, 'registro', 'registros')}.`] : []),
      ].map((a) => <p key={a} className="mt-3 rounded-md border border-pendiente px-3 py-2 text-sm">{a}</p>)}

      <h3 className="mt-5 text-sm font-semibold">Vista previa</h3>
      <div className="mt-2 overflow-x-auto rounded-md border border-linea" tabIndex={0} role="region" aria-label={`Vista previa de la fuente ${letra}`}>
        <table className="cifra w-full text-left text-[13px] whitespace-nowrap">
          <thead className="bg-alto"><tr>
            <th className="px-3 py-2 font-medium text-tenue">Fila</th>
            {archivo.columnas.map((c) => (
              <th key={c} className="px-3 py-2 align-bottom font-medium">{c}{papel(c) && <span className="block font-normal text-turquesa">{papel(c)}</span>}</th>
            ))}
          </tr></thead>
          <tbody>{archivo.filas.slice(0, 5).map((f) => (
            <tr key={f.fila} className="border-t border-linea"><td className="px-3 py-1.5 text-tenue">{f.fila}</td>
              {archivo.columnas.map((c) => <td key={c} className="px-3 py-1.5">{f.valores[c] || <span className="text-tenue">vacío</span>}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {lectura && (
        <p className="mt-2 text-[13px] text-suave">
          La primera fila se interpreta como {fmtFecha(lectura.registros[0].fecha)} por {fmtMonto(lectura.registros[0].monto)}.
        </p>
      )}
    </>
  )
}

export function Campo({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return <label className="grid content-start gap-1 text-[13px] text-suave">{nombre}{children}</label>
}
