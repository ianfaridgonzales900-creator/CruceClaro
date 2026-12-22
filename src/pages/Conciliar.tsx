import { useState } from 'react'
import { Campo, CargaFuente } from '../components/CargaFuente'
import { BotonEjemplo, Encabezado } from '../components/Comunes'
import { useApp } from '../contexto'
import { analizar, type Fuente } from '../lib/analizar'
import { OPCIONES_INICIALES } from '../lib/tipos'

function faltante(letra: string, f: Fuente | null): string {
  if (!f) return `Carga el archivo de la fuente ${letra}.`
  const { id, fecha, monto } = f.mapeo
  if (!fecha || !monto) return `Elige las columnas de fecha y monto en la fuente ${letra}.`
  if (new Set([id ?? '', fecha, monto]).size < 3) return `En la fuente ${letra}, cada dato debe usar una columna distinta.`
  return ''
}

export function Conciliar() {
  const { registrar } = useApp()
  const [a, setA] = useState<Fuente | null>(null)
  const [b, setB] = useState<Fuente | null>(null)
  const [op, setOp] = useState(OPCIONES_INICIALES)
  const [tol, setTol] = useState({ monto: '0', dias: '0' })
  const [procesando, setProcesando] = useState(false)

  const monto = Number(tol.monto)
  const dias = Number(tol.dias)
  const toleranciaMal = !(monto >= 0) || !(dias >= 0) || !Number.isInteger(dias)
  const sinCruce = a && b && !(a.mapeo.id && b.mapeo.id) && !op.cruzarPorCampos
  const problema = faltante('A', a) || faltante('B', b)
    || (toleranciaMal ? 'Las tolerancias deben ser números desde 0; los días, enteros.' : '')
    || (sinCruce ? 'Sin identificador en ambas fuentes, activa el cruce por fecha y monto.' : '')

  const ejecutar = () => {
    if (!a || !b || problema) return
    setProcesando(true)
    // Deja que el navegador pinte el botón antes de ocupar el hilo.
    setTimeout(() => {
      registrar(analizar(a, b, { ...op, toleranciaMonto: monto, toleranciaDias: dias }))
      setProcesando(false)
    }, 30)
  }

  return (
    <>
      <Encabezado titulo="Conciliar archivos" acciones={<BotonEjemplo />}>
        Carga los dos archivos, confirma qué columna es cada dato y ejecuta la conciliación. Los archivos no salen de tu navegador.
      </Encabezado>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <CargaFuente letra="A" ayuda="Tu registro interno: ventas, facturas o pagos esperados." fuente={a} onCambio={setA} />
        <CargaFuente letra="B" ayuda="Con qué lo comparas: banco, pasarela de pago u otro sistema." fuente={b} onCambio={setB} />
      </div>

      <section className="panel mt-4 p-5">
        <h2 className="text-[17px] font-semibold">Reglas de comparación</h2>
        <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-[repeat(2,minmax(0,180px))_1fr]">
          <Campo nombre="Diferencia de monto aceptada">
            <input className="campo cifra" type="number" min="0" step="0.01" inputMode="decimal" value={tol.monto} onChange={(e) => setTol({ ...tol, monto: e.target.value })} />
          </Campo>
          <Campo nombre="Días de diferencia aceptados">
            <input className="campo cifra" type="number" min="0" step="1" inputMode="numeric" value={tol.dias} onChange={(e) => setTol({ ...tol, dias: e.target.value })} />
          </Campo>
          <div className="grid gap-3 text-sm">
            <Casilla marcada={op.cruzarPorCampos} onCambio={(v) => setOp({ ...op, cruzarPorCampos: v })} nombre="Cruzar por fecha y monto cuando no coincida el identificador"
              detalle="Si ambos tienen un identificador distinto, se marca como diferencia para que lo confirmes." />
            <Casilla marcada={op.idFlexible} onCambio={(v) => setOp({ ...op, idFlexible: v })} nombre="Ignorar guiones y ceros a la izquierda en el identificador"
              detalle="Trata FAC-0012 y FAC12 como el mismo código." />
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className="boton boton-principal min-h-11 px-6" onClick={ejecutar} disabled={!!problema || procesando}>{procesando ? 'Conciliando…' : 'Conciliar'}</button>
        <p role="status" className="text-sm text-suave">{problema}</p>
      </div>
    </>
  )
}

function Casilla({ marcada, onCambio, nombre, detalle }: { marcada: boolean; onCambio: (v: boolean) => void; nombre: string; detalle: string }) {
  return (
    <label className="flex cursor-pointer gap-3">
      <input type="checkbox" checked={marcada} onChange={(e) => onCambio(e.target.checked)} className="mt-0.5 size-4.5 shrink-0 accent-turquesa" />
      <span>{nombre}<span className="block text-[13px] text-tenue">{detalle}</span></span>
    </label>
  )
}
