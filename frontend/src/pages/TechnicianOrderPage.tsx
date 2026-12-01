import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileText,
  LoaderCircle,
  MapPin,
  Navigation,
  Upload,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { EvidenceThumbnail } from '../components/EvidenceThumbnail'
import { FormularioBaixaOs } from '../components/FormularioBaixaOs'
import { StatusBadge } from '../components/StatusBadge'
import { api, getApiErrorMessage } from '../services/api'
import type { EncerrarOrdemServicoInput, EtapaEvidencia, OrdemServico, StatusOs } from '../types'

const stages: { key: EtapaEvidencia; label: string; description: string }[] = [
  { key: 'ANTES', label: 'Antes', description: 'Registre as condições antes de iniciar.' },
  { key: 'DURANTE', label: 'Durante', description: 'Adicione fotos durante a execução.' },
  { key: 'DEPOIS', label: 'Depois', description: 'Mostre o resultado do atendimento.' },
]

const stepLabels = ['Início', 'Evidências', 'Relatório']

function formatDateTime(value: string | null) {
  if (!value) return 'Não definido'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Não definido'
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function statusAction(status: StatusOs) {
  if (status === 'ABERTA') return { next: 'EM_DESLOCAMENTO' as const, label: 'Iniciar deslocamento' }
  if (status === 'EM_DESLOCAMENTO') return { next: 'EM_EXECUCAO' as const, label: 'Iniciar execução' }
  return null
}

export function TechnicianOrderPage() {
  const { id: idParam } = useParams()
  const orderId = Number(idParam)
  const [order, setOrder] = useState<OrdemServico | null>(null)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [closing, setClosing] = useState(false)
  const [uploadingStage, setUploadingStage] = useState<EtapaEvidencia | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadOrder = useCallback(async () => {
    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      setError('Identificador de ordem inválido.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await api.getOrder(orderId)
      setOrder(result)
      if (result.status === 'EM_EXECUCAO' || result.status === 'CONCLUIDA') setStep(2)
      if (result.status === 'CONCLUIDA') setStep(3)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Não foi possível carregar esta ordem.'))
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => { void loadOrder() }, [loadOrder])

  const evidenceByStage = useMemo(() => {
    const evidences = order?.evidencias ?? []
    return Object.fromEntries(stages.map((stage) => [
      stage.key,
      evidences.filter((evidence) => evidence.etapa === stage.key),
    ])) as Record<EtapaEvidencia, NonNullable<OrdemServico['evidencias']>>
  }, [order?.evidencias])

  async function updateStatus(nextStatus: StatusOs) {
    if (!order) return
    setUpdatingStatus(true)
    setError('')
    setSuccess('')
    try {
      const updated = await api.updateOrderStatus(order.id, nextStatus)
      setOrder(updated)
      if (nextStatus === 'EM_EXECUCAO') setStep(2)
      setSuccess(nextStatus === 'EM_DESLOCAMENTO' ? 'Deslocamento iniciado.' : 'Execução iniciada.')
    } catch (statusError) {
      setError(getApiErrorMessage(statusError, 'Não foi possível atualizar o status.'))
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function uploadEvidence(event: ChangeEvent<HTMLInputElement>, stage: EtapaEvidencia) {
    const file = event.target.files?.[0]
    if (!file || !order) return
    setError('')
    setSuccess('')
    if (file.size > 10 * 1024 * 1024) {
      setError('A imagem não pode exceder 10 MB.')
      event.target.value = ''
      return
    }
    const extension = file.name.split('.').pop()?.toLowerCase()
    const supportedType = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)
    const supportedExtension = ['jpg', 'jpeg', 'png', 'webp'].includes(extension ?? '')
    if (file.size === 0 || (!supportedType && !supportedExtension)) {
      setError('Envie uma imagem JPG, PNG ou WEBP.')
      event.target.value = ''
      return
    }

    setUploadingStage(stage)
    try {
      await api.uploadEvidence(order.id, file, stage)
      const updated = await api.getOrder(order.id)
      setOrder(updated)
      setSuccess(`Foto adicionada à etapa ${stage.toLowerCase()}.`)
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError, 'Não foi possível enviar a evidência.'))
    } finally {
      setUploadingStage(null)
      event.target.value = ''
    }
  }

  async function finalizeOrder(data: EncerrarOrdemServicoInput) {
    if (!order) return
    setClosing(true)
    setError('')
    setSuccess('')
    try {
      await api.closeOrder(order.id, data)
      setOrder(await api.getOrder(order.id))
      setStep(3)
      setSuccess('OS concluída. A sincronização do evento da Agenda foi solicitada.')
    } catch (closeError) {
      setError(getApiErrorMessage(closeError, 'Não foi possível encerrar a OS.'))
    } finally {
      setClosing(false)
    }
  }

  if (loading) {
    return <AppShell title="Atendimento"><div className="rounded-2xl bg-white p-12 text-center text-sm text-slate-500">Carregando ordem de serviço...</div></AppShell>
  }
  if (!order) {
    return (
      <AppShell title="Atendimento">
        <div role="alert" className="rounded-2xl border border-rose-100 bg-white p-8 text-center">
          <p className="text-sm text-rose-700">{error || 'Ordem não encontrada.'}</p>
          <Link to="/tecnico/agenda" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700"><ArrowLeft size={16} /> Voltar à agenda</Link>
        </div>
      </AppShell>
    )
  }

  const action = statusAction(order.status)
  const isFinal = order.status === 'CONCLUIDA' || order.status === 'CANCELADA'
  const canOpenReport = order.status === 'EM_EXECUCAO' && order.evidencias.length > 0
  const encodedAddress = encodeURIComponent(order.enderecoCompleto)
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`

  return (
    <AppShell title="Execução da OS">
      <Link to="/tecnico/agenda" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-700">
        <ArrowLeft size={16} /> Minha agenda
      </Link>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold text-brand-600">{order.protocolo}</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">{order.clienteNome}</h2>
            <p className="mt-1 text-sm text-slate-500">{order.tipoServico.replaceAll('_', ' ')}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 text-sm text-slate-600"><MapPin size={17} className="mt-0.5 shrink-0 text-brand-600" /><span>{order.enderecoCompleto}<span className="block text-xs text-slate-400">CEP {order.cep}</span></span></div>
          <div className="flex items-start gap-2.5 text-sm text-slate-600"><ClipboardCheck size={17} className="mt-0.5 shrink-0 text-brand-600" /><span>Agendado para<span className="block text-xs text-slate-400">{formatDateTime(order.dataAgendamento)}</span></span></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Navigation size={15} /> Abrir no Google Maps</a>
          <a href={`https://waze.com/ul?q=${encodedAddress}&navigate=yes`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><MapPin size={15} /> Abrir no Waze</a>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-7">
        <ol className="mb-7 grid grid-cols-3 gap-2" aria-label="Etapas do atendimento">
          {stepLabels.map((label, index) => {
            const number = index + 1
            const isActive = step === number
            const isComplete = step > number
            const disabled = number === 2 && !['EM_EXECUCAO', 'CONCLUIDA'].includes(order.status)
              || number === 3 && !canOpenReport && order.status !== 'CONCLUIDA'
            return (
              <li key={label}>
                <button type="button" disabled={disabled} onClick={() => setStep(number)} className={`flex w-full items-center gap-2 rounded-xl px-2 py-3 text-left text-xs font-bold transition sm:px-4 ${
                  isActive ? 'bg-brand-50 text-brand-700' : isComplete ? 'text-emerald-700' : 'text-slate-400'
                } disabled:cursor-not-allowed disabled:opacity-45`}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                    isActive ? 'bg-brand-600 text-white' : isComplete ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                  }`}>{isComplete ? <Check size={14} /> : number}</span>
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{number}. {label}</span>
                </button>
              </li>
            )
          })}
        </ol>

        {error && <p role="alert" className="mb-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        {success && <p role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}
        {isFinal && <p className="mb-5 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">{order.status === 'CONCLUIDA' ? 'Esta ordem já foi concluída.' : 'Esta ordem foi cancelada.'}</p>}

        {step === 1 && (
          <section>
            <StepHeading icon={<Navigation size={19} />} title="Deslocamento e execução" description="Atualize o status conforme o atendimento avança." />
            <div className="my-6 space-y-3">
              <ProgressRow complete={order.status !== 'ABERTA'} label="Deslocamento iniciado" />
              <ProgressRow complete={order.status === 'EM_EXECUCAO' || order.status === 'CONCLUIDA'} label="Execução em campo" />
            </div>
            {action && !isFinal ? (
              <button type="button" onClick={() => void updateStatus(action.next)} disabled={updatingStatus} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50 sm:w-auto">
                {updatingStatus ? <LoaderCircle size={17} className="animate-spin" /> : <Navigation size={17} />}
                {updatingStatus ? 'Atualizando...' : action.label}
              </button>
            ) : order.status === 'EM_EXECUCAO' ? (
              <button type="button" onClick={() => setStep(2)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700 sm:w-auto">
                Ir para evidências <ArrowRight size={17} />
              </button>
            ) : null}
          </section>
        )}

        {step === 2 && (
          <section>
            <StepHeading icon={<Upload size={19} />} title="Evidências fotográficas" description="Registre imagens do atendimento. No celular, a câmera traseira pode ser aberta diretamente." />
            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {stages.map((stage) => (
                <div key={stage.key} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-800">{stage.label}</h3>
                      <p className="mt-1 text-xs text-slate-500">{stage.description}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">{evidenceByStage[stage.key].length}</span>
                  </div>
                  <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-3 text-xs font-bold text-brand-700 transition hover:bg-brand-100">
                    {uploadingStage === stage.key ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
                    {uploadingStage === stage.key ? 'Enviando foto...' : 'Tirar ou escolher foto'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={(event) => void uploadEvidence(event, stage.key)}
                      disabled={Boolean(uploadingStage) || isFinal}
                      className="sr-only"
                    />
                  </label>
                  {evidenceByStage[stage.key].length > 0 && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {evidenceByStage[stage.key].map((evidence) => <EvidenceThumbnail key={evidence.id} evidence={evidence} />)}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={16} /> Voltar</button>
              <button type="button" onClick={() => setStep(3)} disabled={!canOpenReport || isFinal} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
                {isFinal ? 'OS encerrada' : 'Continuar para relatório'} <ArrowRight size={16} />
              </button>
            </div>
            {!order.evidencias.length && <p className="mt-3 text-right text-xs text-amber-700">Adicione ao menos uma evidência para continuar e encerrar a OS.</p>}
          </section>
        )}

        {step === 3 && (
          <section>
            <StepHeading icon={<FileText size={19} />} title="Relatório técnico" description="Preencha a baixa estruturada para este tipo de serviço." />
            {closing && <p role="status" className="my-4 text-sm text-slate-500">Finalizando atendimento e sincronizando a Agenda...</p>}
            <div className="mt-6">
              <FormularioBaixaOs
                tipoServico={order.tipoServico}
                evidenceCount={order.evidencias.length}
                onSubmit={finalizeOrder}
                disabled={isFinal || closing}
                initialReport={order.relatorioTecnico ?? ''}
              />
            </div>
            {isFinal && <Link to="/tecnico/agenda" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700"><CheckCircle2 size={17} /> Voltar à agenda</Link>}
            {!isFinal && <button type="button" onClick={() => setStep(2)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={16} /> Voltar às evidências</button>}
          </section>
        )}
      </section>
    </AppShell>
  )
}

function StepHeading({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">{icon}</span>
      <div><h2 className="font-display text-lg font-bold text-ink">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p></div>
    </div>
  )
}

function ProgressRow({ complete, label }: { complete: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 px-4 py-3">
      {complete ? <CheckCircle2 size={19} className="text-emerald-500" /> : <Circle size={19} className="text-slate-300" />}
      <span className={`text-sm font-medium ${complete ? 'text-slate-700' : 'text-slate-400'}`}>{label}</span>
    </div>
  )
}
