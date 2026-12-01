import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { CheckCircle2, LoaderCircle, Plus, RefreshCw, UserRound, Wifi, WifiOff } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { api, getApiErrorMessage } from '../services/api'
import type { AdminUsuarioInput, Technician } from '../types'

const emptyForm: AdminUsuarioInput = {
  nome: '',
  email: '',
  senha: '',
  matricula: '',
  telefone: '',
  regiao: '',
}

export function AdminTeamPage() {
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [nameFilter, setNameFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState<AdminUsuarioInput>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changingId, setChangingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadTechnicians = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const filters: { nome?: string; ativo?: boolean } = {}
      if (nameFilter.trim()) filters.nome = nameFilter.trim()
      if (statusFilter) filters.ativo = statusFilter === 'true'
      setTechnicians(await api.listAdminTechnicians(filters))
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Não foi possível carregar a equipe.'))
    } finally {
      setLoading(false)
    }
  }, [nameFilter, statusFilter])

  useEffect(() => { void loadTechnicians() }, [loadTechnicians])

  async function createTechnician(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.createTechnician(form)
      setForm(emptyForm)
      setSuccess('Técnico cadastrado com sucesso.')
      await loadTechnicians()
    } catch (createError) {
      setError(getApiErrorMessage(createError, 'Não foi possível cadastrar o técnico.'))
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(technician: Technician) {
    setChangingId(technician.id)
    setError('')
    setSuccess('')
    try {
      await api.updateUserStatus(technician.id, !technician.ativo)
      setSuccess(`${technician.nome} ${technician.ativo ? 'desativado' : 'ativado'} com sucesso.`)
      await loadTechnicians()
    } catch (statusError) {
      setError(getApiErrorMessage(statusError, 'Não foi possível alterar o status do usuário.'))
    } finally {
      setChangingId(null)
    }
  }

  function update<K extends keyof AdminUsuarioInput>(key: K, value: AdminUsuarioInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <AppShell title="Gestão de técnicos" description="Cadastre e acompanhe os profissionais da equipe de campo.">
      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}

      <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><UserRound size={20} /></span>
          <div><h2 className="font-display text-lg font-bold text-ink">Cadastrar técnico</h2><p className="mt-1 text-xs text-slate-500">A senha deve conter entre 12 e 72 caracteres.</p></div>
        </div>
        <form onSubmit={(event) => void createTechnician(event)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Nome completo"><input required maxLength={120} value={form.nome} onChange={(event) => update('nome', event.target.value)} /></Field>
          <Field label="E-mail"><input required type="email" maxLength={254} value={form.email} onChange={(event) => update('email', event.target.value)} /></Field>
          <Field label="Senha inicial"><input required type="password" minLength={12} maxLength={72} value={form.senha} onChange={(event) => update('senha', event.target.value)} /></Field>
          <Field label="Matrícula (opcional)"><input maxLength={40} value={form.matricula} onChange={(event) => update('matricula', event.target.value)} /></Field>
          <Field label="Telefone (opcional)"><input type="tel" maxLength={30} value={form.telefone} onChange={(event) => update('telefone', event.target.value)} /></Field>
          <Field label="Região (opcional)"><input maxLength={100} value={form.regiao} onChange={(event) => update('regiao', event.target.value)} /></Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50">
              {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />} {saving ? 'Cadastrando...' : 'Cadastrar técnico'}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div><h2 className="font-display text-lg font-bold text-ink">Técnicos cadastrados</h2><p className="mt-1 text-xs text-slate-500">{technicians.length} profissional(is) nesta visualização.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input aria-label="Filtrar por nome" placeholder="Filtrar por nome" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-500" />
            <select aria-label="Filtrar por status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-500">
              <option value="">Todos os status</option>
              <option value="true">Ativos</option>
              <option value="false">Inativos</option>
            </select>
            <button type="button" onClick={() => void loadTechnicians()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 disabled:opacity-50">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Atualizar
            </button>
          </div>
        </div>
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Carregando equipe...</div>
        ) : technicians.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Nenhum técnico encontrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr><th className="px-5 py-3">Técnico</th><th className="px-4 py-3">Equipe</th><th className="px-4 py-3">Ordens atribuídas</th><th className="px-4 py-3">Google Agenda</th><th className="px-5 py-3 text-right">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {technicians.map((technician) => (
                  <tr key={technician.id}>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">{technician.nome}</p>
                      <p className="mt-1 text-xs text-slate-500">{technician.email}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">{[technician.matricula, technician.regiao, technician.telefone].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="px-4 py-4 text-sm font-semibold text-slate-700">{technician.ordensAtribuidas ?? 0}</td>
                    <td className="px-4 py-4">
                      {technician.googleCalendarConnected
                        ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><Wifi size={14} /> Vinculado</span>
                        : <span className="inline-flex items-center gap-1.5 text-xs text-slate-400"><WifiOff size={14} /> Não vinculado</span>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button type="button" onClick={() => void toggleActive(technician)} disabled={changingId === technician.id} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold disabled:opacity-50 ${technician.ativo ? 'bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700' : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'}`}>
                        {changingId === technician.id ? <LoaderCircle size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                        {technician.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-600"><span className="mb-1.5 block">{label}</span>{children}</label>
}
