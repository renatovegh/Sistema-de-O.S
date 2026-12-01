import { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  ExternalLink,
  MapPin,
  Navigation,
  RefreshCw,
  Wifi,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { StatusBadge } from '../components/StatusBadge'
import { useAuth } from '../contexts/AuthContext'
import { api, getApiErrorMessage } from '../services/api'
import type { OrdemServico } from '../types'

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function todayLabel() {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

function formatTime(value: string | null) {
  if (!value) return 'Horário não definido'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Horário não definido'
    : new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date)
}

function serviceTitle(order: OrdemServico) {
  const labels = {
    CONSTRUCAO_MDU: 'Construção MDU',
    MANUTENCAO: 'Manutenção',
    INSTALACAO_CLIENTE: 'Instalação Casa Cliente',
    ATIVACAO: 'Ativação',
    VISTORIA: 'Vistoria',
  } as const
  return labels[order.tipoServico]
}

export function TechnicianAgendaPage() {
  const { googleCalendarConnected, connectGoogleCalendar } = useAuth()
  const [orders, setOrders] = useState<OrdemServico[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState('')

  const loadAgenda = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const date = localDateKey()
      const page = await api.listOrders({
        dataInicio: `${date}T00:00:00`,
        dataFim: `${date}T23:59:59`,
        page: 0,
        size: 100,
        sort: 'dataAgendamento,asc',
      })
      setOrders(page.content)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Não foi possível carregar sua agenda.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadAgenda() }, [loadAgenda])

  async function handleConnectCalendar() {
    setConnecting(true)
    setError('')
    try {
      await connectGoogleCalendar()
    } catch (connectError) {
      setError(getApiErrorMessage(connectError, 'Não foi possível iniciar a conexão com o Google Agenda.'))
      setConnecting(false)
    }
  }

  return (
    <AppShell title="Minha agenda" description={todayLabel()}>
      <section className="mb-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-ink to-[#243d64] p-5 text-white shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-blue-200"><CalendarDays size={23} /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-200">Atendimentos de hoje</p>
            <h2 className="mt-1 font-display text-xl font-extrabold">{todayLabel()}</h2>
            <p className="mt-1 text-sm text-slate-300">{orders.length} ordem(ns) atribuída(s) para hoje</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <button type="button" onClick={() => void handleConnectCalendar()} disabled={connecting || googleCalendarConnected} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
            googleCalendarConnected
              ? 'bg-emerald-400/15 text-emerald-200'
              : 'bg-white text-ink hover:bg-blue-50'
          } disabled:cursor-default`}>
            {googleCalendarConnected ? <Wifi size={17} /> : <CalendarDays size={17} />}
            {connecting ? 'Conectando...' : googleCalendarConnected ? 'Google Agenda conectado' : 'Conectar Google Agenda'}
          </button>
          {!googleCalendarConnected && <span className="text-[11px] text-slate-300">Sincronize seus atendimentos com sua agenda</span>}
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">Roteiro do dia</h3>
          <p className="mt-1 text-xs text-slate-500">Acesse o endereço, confira o serviço e atualize cada etapa.</p>
        </div>
        <button type="button" onClick={() => void loadAgenda()} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Atualizar
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center text-sm text-slate-500">Carregando seus atendimentos...</div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
          <CalendarDays size={28} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-700">Nenhuma OS agendada para hoje</h3>
          <p className="mt-1 text-sm text-slate-500">Quando houver atendimentos atribuídos, eles aparecerão aqui.</p>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {orders.map((order, index) => <AgendaCard key={order.id} order={order} index={index} />)}
        </div>
      )}
    </AppShell>
  )
}

function AgendaCard({ order, index }: { order: OrdemServico; index: number }) {
  const encodedAddress = encodeURIComponent(order.enderecoCompleto)
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`
  const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`
  const isFinal = order.status === 'CONCLUIDA' || order.status === 'CANCELADA'

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><span className="text-xs font-extrabold">{String(index + 1).padStart(2, '0')}</span></span>
          <div>
            <span className="block text-xs font-bold text-brand-600">{order.protocolo}</span>
            <span className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Clock3 size={12} /> {formatTime(order.dataAgendamento)}</span>
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="px-5 py-4">
        <h3 className="font-display text-lg font-bold text-ink">{serviceTitle(order)}</h3>
        <p className="mt-1 text-sm font-medium text-slate-700">{order.clienteNome}</p>
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-600">
          <MapPin size={17} className="mt-0.5 shrink-0 text-brand-600" />
          <span>{order.enderecoCompleto}<span className="block text-xs text-slate-400">CEP {order.cep}</span></span>
        </div>
        {order.observacoesGestor && (
          <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-500">{order.observacoesGestor}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4">
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50">
          <Navigation size={15} /> Google Maps <ExternalLink size={12} />
        </a>
        <a href={wazeUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50">
          <MapPin size={15} /> Waze <ExternalLink size={12} />
        </a>
        <Link to={`/tecnico/os/${order.id}`} className={`inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
          isFinal ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-brand-600 text-white hover:bg-brand-700'
        }`}>
          {isFinal ? 'Ver atendimento' : 'Abrir atendimento'} <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  )
}
