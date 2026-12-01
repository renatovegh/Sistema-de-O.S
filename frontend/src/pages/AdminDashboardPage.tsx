import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FilterX,
  Plus,
  Search,
  UsersRound,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { StatusBadge } from '../components/StatusBadge'
import { api, getApiErrorMessage } from '../services/api'
import type {
  BaixaOsResponse,
  CreateOrderInput,
  OrderFilters,
  OrdemServico,
  PageResponse,
  StatusOs,
  Technician,
  TipoServico,
} from '../types'

const serviceOptions: { value: TipoServico; label: string }[] = [
  { value: 'CONSTRUCAO_MDU', label: 'Construção MDU' },
  { value: 'MANUTENCAO', label: 'Manutenção' },
  { value: 'INSTALACAO_CLIENTE', label: 'Instalação Casa Cliente' },
  { value: 'ATIVACAO', label: 'Ativação' },
  { value: 'VISTORIA', label: 'Vistoria' },
]

const statusOptions: { value: StatusOs; label: string }[] = [
  { value: 'ABERTA', label: 'Aberta' },
  { value: 'EM_DESLOCAMENTO', label: 'Em deslocamento' },
  { value: 'EM_EXECUCAO', label: 'Em execução' },
  { value: 'CONCLUIDA', label: 'Concluída' },
  { value: 'CANCELADA', label: 'Cancelada' },
]

interface Filters {
  status: string
  tecnicoId: string
  tipoServico: string
  dataInicio: string
  dataFim: string
  search: string
}

interface Metrics {
  abertas: number
  emExecucao: number
  concluidasHoje: number
}

const emptyFilters: Filters = {
  status: '',
  tecnicoId: '',
  tipoServico: '',
  dataInicio: '',
  dataFim: '',
  search: '',
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

function serviceLabel(value: TipoServico) {
  return serviceOptions.find((option) => option.value === value)?.label ?? value
}

function getLocalDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

async function getOrdersCompletedToday() {
  const firstPage = await api.listOrders({ status: 'CONCLUIDA', page: 0, size: 100 })
  const pages = [firstPage]
  for (let page = 1; page < firstPage.totalPages; page += 1) {
    pages.push(await api.listOrders({ status: 'CONCLUIDA', page, size: 100 }))
  }
  return pages
    .flatMap((page) => page.content)
    .filter((order) => order.dataConclusao?.slice(0, 10) === localDateKey()).length
}

async function loadMetrics(): Promise<Metrics> {
  const [abertasPage, deslocamentoPage, execucaoPage, concluidasHoje] = await Promise.all([
    api.listOrders({ status: 'ABERTA', page: 0, size: 1 }),
    api.listOrders({ status: 'EM_DESLOCAMENTO', page: 0, size: 1 }),
    api.listOrders({ status: 'EM_EXECUCAO', page: 0, size: 1 }),
    getOrdersCompletedToday(),
  ])
  return {
    abertas: abertasPage.totalElements + deslocamentoPage.totalElements,
    emExecucao: execucaoPage.totalElements,
    concluidasHoje,
  }
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function AdminDashboardPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [page, setPage] = useState<PageResponse<OrdemServico> | null>(null)
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [pageNumber, setPageNumber] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingMetrics, setLoadingMetrics] = useState(true)
  const [error, setError] = useState('')
  const [metricsError, setMetricsError] = useState('')
  const [technicianError, setTechnicianError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [closure, setClosure] = useState<{ order: OrdemServico; data: BaixaOsResponse } | null>(null)
  const [loadingClosureId, setLoadingClosureId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    setLoadingOrders(true)
    setError('')
    const query: OrderFilters = { page: pageNumber, size: 10, sort: 'dataAgendamento,desc' }
    if (filters.status) query.status = filters.status as StatusOs
    if (filters.tecnicoId) query.tecnicoId = filters.tecnicoId
    if (filters.tipoServico) query.tipoServico = filters.tipoServico as TipoServico
    if (filters.dataInicio) query.dataInicio = `${filters.dataInicio}T00:00:00`
    if (filters.dataFim) query.dataFim = `${filters.dataFim}T23:59:59`

    api.listOrders(query)
      .then((result) => { if (active) setPage(result) })
      .catch((loadError: unknown) => { if (active) setError(getApiErrorMessage(loadError, 'Não foi possível carregar as ordens.')) })
      .finally(() => { if (active) setLoadingOrders(false) })
    return () => { active = false }
  }, [filters.status, filters.tecnicoId, filters.tipoServico, filters.dataInicio, filters.dataFim, pageNumber, reloadKey])

  useEffect(() => {
    let active = true
    api.listTechnicians()
      .then((result) => { if (active) setTechnicians(result) })
      .catch((loadError: unknown) => {
        if (active) setTechnicianError(getApiErrorMessage(loadError, 'Não foi possível carregar os técnicos.'))
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    setLoadingMetrics(true)
    setMetricsError('')
    loadMetrics()
      .then((result) => { if (active) setMetrics(result) })
      .catch((loadError: unknown) => {
        if (active) setMetricsError(getApiErrorMessage(loadError, 'Não foi possível atualizar as métricas.'))
      })
      .finally(() => { if (active) setLoadingMetrics(false) })
    return () => { active = false }
  }, [reloadKey])

  const visibleOrders = useMemo(() => {
    const query = filters.search.trim().toLocaleLowerCase('pt-BR')
    if (!query) return page?.content ?? []
    return (page?.content ?? []).filter((order) =>
      [order.protocolo, order.clienteNome, order.enderecoCompleto, order.tecnicoNome ?? '']
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(query)),
    )
  }, [filters.search, page])

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
    if (key !== 'search') setPageNumber(0)
  }

  const refresh = useCallback(() => setReloadKey((key) => key + 1), [])

  async function handleReportDownload(order: OrdemServico) {
    setDownloadingId(order.id)
    setError('')
    try {
      const report = await api.downloadReport(order.id)
      downloadBlob(report, `${order.protocolo}.pdf`)
    } catch (downloadError) {
      setError(getApiErrorMessage(downloadError, 'Não foi possível baixar o relatório PDF.'))
    } finally {
      setDownloadingId(null)
    }
  }

  async function handleClosureDetails(order: OrdemServico) {
    setLoadingClosureId(order.id)
    setError('')
    try {
      const data = await api.getOrderClosure(order.id)
      setClosure({ order, data })
    } catch (closureError) {
      setError(getApiErrorMessage(closureError, 'Não foi possível carregar os detalhes da baixa.'))
    } finally {
      setLoadingClosureId(null)
    }
  }

  function clearFilters() {
    setFilters(emptyFilters)
    setPageNumber(0)
  }

  return (
    <AppShell title="Painel operacional" description="Acompanhe a operação, distribua atendimentos e consulte os resultados da equipe.">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Visão geral</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">Ordens de serviço</h2>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-brand-700">
          <Plus size={18} /> Nova ordem de serviço
        </button>
      </div>

      {metricsError && <p role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{metricsError}</p>}
      <section className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Métricas da operação">
        <MetricCard label="OS abertas" value={metrics?.abertas} loading={loadingMetrics} icon={ClipboardList} accent="amber" hint="Abertas e em deslocamento" />
        <MetricCard label="Em execução" value={metrics?.emExecucao} loading={loadingMetrics} icon={Activity} accent="violet" hint="Atendimentos em campo" />
        <MetricCard label="Concluídas hoje" value={metrics?.concluidasHoje} loading={loadingMetrics} icon={CheckCircle2} accent="emerald" hint="Baixas registradas hoje" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3 className="font-display text-base font-bold text-ink">Atendimentos</h3>
            <p className="mt-1 text-xs text-slate-500">Filtre e acompanhe as ordens da equipe.</p>
          </div>
          <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {page?.totalElements ?? 0} registros
          </span>
        </div>

        <div className="grid gap-3 border-b border-slate-100 px-4 py-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-6">
          <label className="relative sm:col-span-2 xl:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Buscar cliente, protocolo ou endereço" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </label>
          <select aria-label="Filtrar por status" value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100">
            <option value="">Todos os status</option>
            {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <select aria-label="Filtrar por técnico" value={filters.tecnicoId} onChange={(event) => updateFilter('tecnicoId', event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100">
            <option value="">Todos os técnicos</option>
            {technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.nome}</option>)}
          </select>
          <select aria-label="Filtrar por tipo de serviço" value={filters.tipoServico} onChange={(event) => updateFilter('tipoServico', event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100">
            <option value="">Todos os serviços</option>
            {serviceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="button" onClick={clearFilters} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <FilterX size={15} /> Limpar
          </button>
          <label className="text-xs font-semibold text-slate-500">
            De
            <input type="date" value={filters.dataInicio} onChange={(event) => updateFilter('dataInicio', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Até
            <input type="date" value={filters.dataFim} onChange={(event) => updateFilter('dataFim', event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          </label>
        </div>

        {(technicianError || error) && (
          <div role="alert" className="mx-4 mt-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6">
            {error || technicianError}
          </div>
        )}

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-3">Ordem / cliente</th>
                <th className="px-4 py-3">Serviço</th>
                <th className="px-4 py-3">Técnico</th>
                <th className="px-4 py-3">Agendamento</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Relatório</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <span className="block text-xs font-bold text-brand-600">{order.protocolo}</span>
                    <span className="mt-1 block text-sm font-semibold text-slate-800">{order.clienteNome}</span>
                    <span className="mt-0.5 block max-w-xs truncate text-xs text-slate-500">{order.enderecoCompleto}</span>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">{serviceLabel(order.tipoServico)}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{order.tecnicoNome || 'Não atribuído'}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{formatDateTime(order.dataAgendamento)}</td>
                  <td className="px-4 py-4"><StatusBadge status={order.status} /></td>
                  <td className="px-6 py-4 text-right">
                    {order.status === 'CONCLUIDA' && (
                      <div className="flex justify-end gap-2">
                        <button type="button" disabled={loadingClosureId === order.id} onClick={() => void handleClosureDetails(order)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                          {loadingClosureId === order.id ? 'Carregando' : 'Detalhes'}
                        </button>
                        <button type="button" disabled={downloadingId === order.id} onClick={() => void handleReportDownload(order)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50">
                          <Download size={14} /> {downloadingId === order.id ? 'Baixando' : 'PDF'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 p-4 md:hidden">
          {visibleOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              downloading={downloadingId === order.id}
              loadingDetails={loadingClosureId === order.id}
              onDownload={() => void handleReportDownload(order)}
              onDetails={() => void handleClosureDetails(order)}
            />
          ))}
        </div>

        {loadingOrders ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">Carregando ordens de serviço...</div>
        ) : visibleOrders.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <UsersRound size={25} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">Nenhuma ordem encontrada</p>
            <p className="mt-1 text-xs text-slate-500">Ajuste os filtros ou cadastre uma nova ordem.</p>
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 sm:px-6">
          <p className="text-xs text-slate-500">Página {page ? page.number + 1 : pageNumber + 1} de {Math.max(page?.totalPages ?? 0, 1)}</p>
          <div className="flex gap-2">
            <button type="button" disabled={pageNumber === 0 || loadingOrders} onClick={() => setPageNumber((value) => Math.max(0, value - 1))} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40" aria-label="Página anterior">
              <ChevronLeft size={17} />
            </button>
            <button type="button" disabled={!page || page.last || loadingOrders} onClick={() => setPageNumber((value) => value + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40" aria-label="Próxima página">
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <CreateOrderModal
          technicians={technicians}
          errorLoadingTechnicians={technicianError}
          onClose={() => setModalOpen(false)}
          onCreated={() => {
            setModalOpen(false)
            setPageNumber(0)
            refresh()
          }}
        />
      )}
      {closure && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/50 p-3 backdrop-blur-sm sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="closure-title" className="my-auto max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
              <div><p className="text-xs font-bold text-brand-600">{closure.order.protocolo}</p><h2 id="closure-title" className="mt-1 font-display text-lg font-bold text-ink">Detalhes completos da baixa</h2></div>
              <button type="button" onClick={() => setClosure(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100">Fechar</button>
            </header>
            <div className="max-h-[calc(90vh-76px)] overflow-y-auto p-5 sm:p-7">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Resumo para o relatório</h3>
              <p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{closure.data.relatorioTecnico}</p>
              <h3 className="mt-6 text-xs font-bold uppercase tracking-wide text-slate-500">Payload estruturado completo</h3>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-5 text-slate-100">{JSON.stringify(closure.data.dadosBaixa, null, 2)}</pre>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  )
}

function MetricCard({
  label,
  value,
  loading,
  icon: Icon,
  accent,
  hint,
}: {
  label: string
  value?: number
  loading: boolean
  icon: typeof ClipboardList
  accent: 'amber' | 'violet' | 'emerald'
  hint: string
}) {
  const style = {
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  }[accent]
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={20} /></span>
        <CalendarDays size={16} className="text-slate-300" />
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink">{loading ? '—' : value ?? 0}</p>
      <p className="mt-2 text-xs text-slate-400">{hint}</p>
    </article>
  )
}

function OrderCard({ order, downloading, loadingDetails, onDownload, onDetails }: { order: OrdemServico; downloading: boolean; loadingDetails: boolean; onDownload: () => void; onDetails: () => void }) {
  return (
    <article className="rounded-xl border border-slate-100 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-xs font-bold text-brand-600">{order.protocolo}</span>
          <h4 className="mt-1 truncate text-sm font-bold text-slate-800">{order.clienteNome}</h4>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-3 text-xs text-slate-500">{serviceLabel(order.tipoServico)} · {order.tecnicoNome || 'Sem técnico'}</p>
      <p className="mt-1 truncate text-xs text-slate-400">{order.enderecoCompleto}</p>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{formatDateTime(order.dataAgendamento)}</span>
        {order.status === 'CONCLUIDA' && (
          <span className="flex gap-2">
            <button type="button" disabled={loadingDetails} onClick={onDetails} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-50">{loadingDetails ? '...' : 'Detalhes'}</button>
            <button type="button" disabled={downloading} onClick={onDownload} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 disabled:opacity-50">
              <Download size={13} /> PDF
            </button>
          </span>
        )}
      </div>
    </article>
  )
}

function CreateOrderModal({
  technicians,
  errorLoadingTechnicians,
  onClose,
  onCreated,
}: {
  technicians: Technician[]
  errorLoadingTechnicians: string
  onClose: () => void
  onCreated: () => void
}) {
  const [form, setForm] = useState<CreateOrderInput>({
    clienteNome: '',
    clienteTelefone: '',
    enderecoCompleto: '',
    cep: '',
    tipoServico: 'CONSTRUCAO_MDU',
    dataAgendamento: getLocalDateTimeValue(new Date(Date.now() + 60 * 60 * 1000)),
    observacoesGestor: '',
    tecnicoId: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update<K extends keyof CreateOrderInput>(key: K, value: CreateOrderInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.createOrder(form)
      onCreated()
    } catch (createError) {
      setError(getApiErrorMessage(createError, 'Não foi possível criar a ordem de serviço.'))
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="create-order-title" className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Novo atendimento</p>
            <h2 id="create-order-title" className="mt-1 font-display text-xl font-extrabold text-ink">Abrir ordem de serviço</h2>
            <p className="mt-1 text-xs text-slate-500">Informe os dados do cliente e atribua um técnico.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Fechar"><X size={19} /></button>
        </header>

        <form onSubmit={submit} className="space-y-4 px-5 py-5 sm:px-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nome do cliente" className="sm:col-span-2">
              <input required maxLength={120} value={form.clienteNome} onChange={(event) => update('clienteNome', event.target.value)} placeholder="Nome completo ou razão social" />
            </FormField>
            <FormField label="Telefone">
              <input required type="tel" maxLength={30} pattern="[0-9+() .-]{8,30}" value={form.clienteTelefone} onChange={(event) => update('clienteTelefone', event.target.value)} placeholder="(11) 99999-9999" />
            </FormField>
            <FormField label="CEP">
              <input required inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" maxLength={9} value={form.cep} onChange={(event) => update('cep', event.target.value)} placeholder="00000-000" />
            </FormField>
            <FormField label="Endereço completo" className="sm:col-span-2">
              <input required maxLength={500} value={form.enderecoCompleto} onChange={(event) => update('enderecoCompleto', event.target.value)} placeholder="Rua, número, bairro, cidade e complemento" />
            </FormField>
            <FormField label="Tipo de serviço">
              <select required value={form.tipoServico} onChange={(event) => update('tipoServico', event.target.value as TipoServico)}>
                {serviceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </FormField>
            <FormField label="Data e hora do atendimento">
              <input required type="datetime-local" value={form.dataAgendamento} onChange={(event) => update('dataAgendamento', event.target.value)} />
            </FormField>
            <FormField label="Técnico responsável" className="sm:col-span-2">
              <select required value={form.tecnicoId} onChange={(event) => update('tecnicoId', event.target.value)}>
                <option value="">Selecione um técnico</option>
                {technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.nome} · {technician.email}</option>)}
              </select>
            </FormField>
            <FormField label="Observações para o técnico" className="sm:col-span-2">
              <textarea rows={3} maxLength={5000} value={form.observacoesGestor} onChange={(event) => update('observacoesGestor', event.target.value)} placeholder="Instruções, acesso ao local ou detalhes do atendimento" />
            </FormField>
          </div>

          {errorLoadingTechnicians && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorLoadingTechnicians}</p>}
          {technicians.length === 0 && !errorLoadingTechnicians && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Ainda não há técnicos cadastrados para atribuição.</p>}
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

          <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancelar</button>
            <button type="submit" disabled={saving || technicians.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? 'Salvando...' : 'Criar ordem'} <Plus size={16} />
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function FormField({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  )
}

