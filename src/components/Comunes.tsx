import { CircleCheck, CircleDashed, Copy, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useApp } from '../contexto'
import { ESTADOS } from '../lib/estados'
import type { Estado } from '../lib/tipos'

export const ICONOS = { conciliado: CircleCheck, pendiente: CircleDashed, diferencia: TriangleAlert, duplicado: Copy }

export function InsigniaEstado({ estado }: { estado: Estado }) {
  const Icono = ICONOS[estado]
  return (
    <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
      <Icono size={16} color={ESTADOS[estado].color} aria-hidden />
      {ESTADOS[estado].nombre}
    </span>
  )
}

export function Encabezado({ titulo, children, acciones }: { titulo: string; children?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">{titulo}</h1>
        {children && <div className="mt-1.5 max-w-[68ch] text-suave">{children}</div>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2.5">{acciones}</div>}
    </div>
  )
}

export function BotonEjemplo({ principal = false }: { principal?: boolean }) {
  const { probarEjemplo, cargandoEjemplo } = useApp()
  return (
    <button className={principal ? 'boton boton-principal' : 'boton'} onClick={probarEjemplo} disabled={cargandoEjemplo}>
      Probar con datos de ejemplo
    </button>
  )
}

export function SinAnalisis({ que }: { que: string }) {
  return (
    <div className="panel px-6 py-14 text-center">
      <h2 className="text-xl font-semibold">Todavía no hay un análisis abierto</h2>
      <p className="mx-auto mt-2 max-w-[54ch] text-suave">{que}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href="#/conciliar" className="boton boton-principal">Conciliar archivos</a>
        <BotonEjemplo />
      </div>
    </div>
  )
}
