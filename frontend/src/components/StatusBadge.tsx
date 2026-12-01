import { Circle } from 'lucide-react'
import type { StatusOs } from '../types'

const labels: Record<StatusOs, string> = {
  ABERTA: 'Aberta',
  EM_DESLOCAMENTO: 'Em deslocamento',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
}

const styles: Record<StatusOs, string> = {
  ABERTA: 'bg-amber-50 text-amber-700 ring-amber-200',
  EM_DESLOCAMENTO: 'bg-sky-50 text-sky-700 ring-sky-200',
  EM_EXECUCAO: 'bg-violet-50 text-violet-700 ring-violet-200',
  CONCLUIDA: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELADA: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function StatusBadge({ status }: { status: StatusOs }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      <Circle size={7} fill="currentColor" aria-hidden="true" />
      {labels[status]}
    </span>
  )
}
