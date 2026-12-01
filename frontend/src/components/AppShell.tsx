import { Activity, CalendarDays, ClipboardList, ClipboardPlus, LogOut, UserRound, UsersRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../contexts/AuthContext'

interface AppShellProps {
  title: string
  description?: string
  children: ReactNode
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

export function AppShell({ title, description, children }: AppShellProps) {
  const { user, logout } = useAuth()
  if (!user) return null

  const home = user.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'
  const navigation = user.perfil === 'ADMIN'
    ? [
      { to: '/admin/dashboard', label: 'Ordens de serviço', icon: ClipboardList },
      { to: '/admin/nova-os', label: 'Nova OS', icon: ClipboardPlus },
      { to: '/admin/equipe', label: 'Equipe técnica', icon: UsersRound },
    ]
    : [{ to: '/tecnico/agenda', label: 'Minha agenda', icon: CalendarDays }]

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 bg-white px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
        <NavLink to={home} className="flex items-center gap-3 px-1">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-blue-200">
            <Activity size={21} />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-ink">Vegh<span className="text-brand-600">OS</span></span>
        </NavLink>

        <p className="mb-2 mt-7 hidden px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 lg:block">Operação</p>
        <nav className="mt-4 flex gap-2 overflow-x-auto lg:mt-0 lg:flex-col" aria-label="Navegação principal">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `inline-flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-slate-100 pt-5 lg:block">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-brand-700">
              {initials(user.nome)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{user.nome}</span>
              <span className="block text-xs text-slate-500">{user.perfil === 'ADMIN' ? 'Gestor' : 'Técnico'}</span>
            </span>
            <button type="button" onClick={logout} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Sair">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-10">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">{user.perfil === 'ADMIN' ? 'Painel do gestor' : 'Área do técnico'}</p>
            <h1 className="truncate font-display text-base font-bold text-ink sm:text-lg">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-48 truncate text-sm text-slate-500 sm:block">{user.nome}</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-brand-700 lg:hidden">{initials(user.nome)}</span>
            <button type="button" onClick={logout} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Sair">
              <LogOut size={18} />
            </button>
            <span className="hidden h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 lg:grid" title={user.email}>
              <UserRound size={17} />
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          {description && <p className="-mt-4 mb-6 text-sm text-slate-500">{description}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
