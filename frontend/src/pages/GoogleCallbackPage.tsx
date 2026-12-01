import { useEffect, useState } from 'react'
import { Activity, CheckCircle2, LoaderCircle, XCircle } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api, getApiErrorMessage } from '../services/api'

export function GoogleCallbackPage() {
  const [searchParams] = useSearchParams()
  const { user, markGoogleCalendarConnected } = useAuth()
  const [message, setMessage] = useState('Conectando sua conta Google Agenda...')
  const [error, setError] = useState('')

  useEffect(() => {
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const oauthError = searchParams.get('error')
    if (oauthError) {
      setError('A autorização do Google foi cancelada ou recusada.')
      return
    }
    if (!code || !state) {
      setError('O retorno do Google não contém os dados necessários para concluir a conexão.')
      return
    }

    let active = true
    api.completeGoogleCallback(code, state)
      .then(() => {
        if (!active) return
        markGoogleCalendarConnected()
        setMessage('Google Agenda conectado com sucesso.')
      })
      .catch((callbackError: unknown) => {
        if (active) setError(getApiErrorMessage(callbackError, 'Não foi possível conectar o Google Agenda.'))
      })
    return () => { active = false }
  }, [searchParams, markGoogleCalendarConnected])

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-card sm:p-10">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Activity size={25} />
        </div>
        <p className="font-display text-xl font-extrabold text-ink">VeghOS</p>
        {error ? (
          <>
            <XCircle size={34} className="mx-auto mt-8 text-rose-500" />
            <h1 className="mt-4 text-lg font-bold text-slate-800">Falha na conexão</h1>
            <p role="alert" className="mt-2 text-sm leading-6 text-slate-500">{error}</p>
          </>
        ) : (
          <>
            {message.startsWith('Conectando') ? (
              <LoaderCircle size={34} className="mx-auto mt-8 animate-spin text-brand-600" />
            ) : (
              <CheckCircle2 size={34} className="mx-auto mt-8 text-emerald-500" />
            )}
            <h1 className="mt-4 text-lg font-bold text-slate-800">{message}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">Você pode retornar à sua área de trabalho.</p>
          </>
        )}
        {user && (
          <Link
            to={user.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'}
            className="mt-7 inline-flex rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700"
          >
            Voltar ao VeghOS
          </Link>
        )}
        {!user && (
          <Link to="/login" className="mt-7 inline-flex rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700">
            Entrar no VeghOS
          </Link>
        )}
      </section>
    </main>
  )
}
