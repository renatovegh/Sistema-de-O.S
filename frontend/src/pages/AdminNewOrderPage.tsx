import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ClipboardPlus, LoaderCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { api, getApiErrorMessage } from '../services/api'
import type { CreateOrderInput, Technician, TipoServico } from '../types'

const serviceOptions: { value: TipoServico; label: string }[] = [
  { value: 'CONSTRUCAO_MDU', label: 'Construção MDU' },
  { value: 'MANUTENCAO', label: 'Manutenção' },
  { value: 'INSTALACAO_CLIENTE', label: 'Instalação Casa Cliente' },
  { value: 'ATIVACAO', label: 'Ativação' },
  { value: 'VISTORIA', label: 'Vistoria' },
]

function localDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function AdminNewOrderPage() {
  const navigate = useNavigate()
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [technicianError, setTechnicianError] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<CreateOrderInput>({
    clienteNome: '',
    clienteTelefone: '',
    enderecoCompleto: '',
    cep: '',
    tipoServico: 'CONSTRUCAO_MDU',
    dataAgendamento: localDateTimeValue(new Date(Date.now() + 60 * 60 * 1000)),
    observacoesGestor: '',
    tecnicoId: '',
  })

  useEffect(() => {
    let active = true
    api.listTechnicians()
      .then((result) => { if (active) setTechnicians(result) })
      .catch((loadError: unknown) => {
        if (active) setTechnicianError(getApiErrorMessage(loadError, 'Não foi possível carregar técnicos ativos.'))
      })
    return () => { active = false }
  }, [])

  function update<K extends keyof CreateOrderInput>(key: K, value: CreateOrderInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.createOrder(form)
      navigate('/admin/dashboard')
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Não foi possível criar a ordem de serviço.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell title="Nova ordem de serviço" description="Cadastre o atendimento e atribua um técnico ativo.">
      <Link to="/admin/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-700">
        <ArrowLeft size={16} /> Voltar às ordens
      </Link>
      <form onSubmit={(event) => void submit(event)} className="max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><ClipboardPlus size={21} /></span>
          <div><h2 className="font-display text-xl font-extrabold text-ink">Dados do atendimento</h2><p className="mt-1 text-sm text-slate-500">O protocolo é gerado automaticamente ao salvar.</p></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do cliente" className="sm:col-span-2"><input required maxLength={120} value={form.clienteNome} onChange={(event) => update('clienteNome', event.target.value)} /></Field>
          <Field label="Telefone"><input required type="tel" maxLength={30} pattern="[0-9+() .-]{8,30}" value={form.clienteTelefone} onChange={(event) => update('clienteTelefone', event.target.value)} /></Field>
          <Field label="CEP"><input required pattern="[0-9]{5}-?[0-9]{3}" maxLength={9} value={form.cep} onChange={(event) => update('cep', event.target.value)} /></Field>
          <Field label="Endereço completo" className="sm:col-span-2"><input required maxLength={500} value={form.enderecoCompleto} onChange={(event) => update('enderecoCompleto', event.target.value)} /></Field>
          <Field label="Tipo de serviço">
            <select required value={form.tipoServico} onChange={(event) => update('tipoServico', event.target.value as TipoServico)}>
              {serviceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
          <Field label="Data e hora do atendimento"><input required type="datetime-local" value={form.dataAgendamento} onChange={(event) => update('dataAgendamento', event.target.value)} /></Field>
          <Field label="Técnico responsável" className="sm:col-span-2">
            <select required value={form.tecnicoId} onChange={(event) => update('tecnicoId', event.target.value)}>
              <option value="">Selecione um técnico ativo</option>
              {technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.nome} · {technician.email}</option>)}
            </select>
          </Field>
          <Field label="Observações para o técnico" className="sm:col-span-2">
            <textarea rows={4} maxLength={5000} value={form.observacoesGestor} onChange={(event) => update('observacoesGestor', event.target.value)} />
          </Field>
        </div>
        {technicianError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{technicianError}</p>}
        {!technicianError && technicians.length === 0 && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Cadastre ou ative um técnico antes de abrir uma OS.</p>}
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Link to="/admin/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600">Cancelar</Link>
          <button type="submit" disabled={saving || technicians.length === 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
            {saving && <LoaderCircle size={16} className="animate-spin" />} {saving ? 'Salvando...' : 'Criar ordem de serviço'}
          </button>
        </div>
      </form>
    </AppShell>
  )
}

function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return <label className={`block text-xs font-semibold text-slate-600 ${className}`}><span className="mb-1.5 block">{label}</span>{children}</label>
}
