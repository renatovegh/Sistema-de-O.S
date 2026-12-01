import { useState, type FormEvent } from 'react'
import { Activity, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getApiErrorMessage } from '../services/api'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={user.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const authenticated = await login(email.trim(), password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from || (authenticated.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'), { replace: true })
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, 'Não foi possível entrar. Confira seus dados e tente novamente.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(440px,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-ink px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-36 -top-20 h-[480px] w-[480px] rounded-full border border-white/10 shadow-[0_0_0_70px_rgba(255,255,255,0.025),0_0_0_140px_rgba(255,255,255,0.02)]" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500"><Activity size={22} /></span>
          <span className="font-display text-xl font-extrabold tracking-tight">VeghOS</span>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Operação em campo</p>
          <h1 className="font-display text-5xl font-extrabold leading-[1.12] tracking-tight xl:text-6xl">Serviço bem feito.<br />Do início ao fim.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Organize sua equipe, acompanhe cada atendimento e mantenha os registros técnicos em um só lugar.</p>
          <div className="mt-10 flex items-center gap-3 text-sm text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_5px_rgba(52,211,153,0.12)]" />
            Ordens, evidências e relatórios sincronizados
          </div>
        </div>
        <p className="relative text-xs text-slate-500">VeghOS · Gestão de serviços técnicos</p>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-14 xl:px-20">
        <div className="flex items-center gap-3 lg:invisible">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Activity size={19} /></span>
          <span className="font-display text-lg font-extrabold text-ink">VeghOS</span>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-brand-600">Bem-vindo de volta</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">Acesse sua conta</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Entre para acompanhar suas ordens de serviço.</p>
          </div>
          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">E-mail</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@empresa.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Senha</span>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 hover:text-slate-700" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Entrando...' : 'Entrar'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs leading-5 text-slate-500">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-brand-600" />
            <p>Seu acesso e suas ordens são protegidos por autenticação individual.</p>
          </div>
        </div>
        <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} VeghOS · Gestão de serviços</p>
      </section>
    </main>
  )
}
