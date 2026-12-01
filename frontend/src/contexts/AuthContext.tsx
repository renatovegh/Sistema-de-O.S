import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import { api, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api'
import type { AuthUser, PerfilUsuario } from '../types'

interface TokenClaims {
  sub?: string
  perfil?: PerfilUsuario
  exp?: number
}

interface AuthContextValue {
  user: AuthUser | null
  googleCalendarConnected: boolean
  login: (email: string, senha: string) => Promise<AuthUser>
  logout: () => void
  connectGoogleCalendar: () => Promise<void>
  markGoogleCalendarConnected: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function decodeToken(token: string): TokenClaims {
  const encodedPayload = token.split('.')[1]
  if (!encodedPayload) throw new Error('Token de autenticação inválido.')
  const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const decoded = atob(padded)
  const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes)) as TokenClaims
}

function isProfile(value: unknown): value is PerfilUsuario {
  return value === 'ADMIN' || value === 'TECNICO'
}

function clearStoredSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(USER_STORAGE_KEY)
}

function restoreSession(): AuthUser | null {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const savedUser = localStorage.getItem(USER_STORAGE_KEY)
  if (!token || !savedUser) {
    if (token || savedUser) clearStoredSession()
    return null
  }

  try {
    const claims = decodeToken(token)
    const user = JSON.parse(savedUser) as AuthUser
    if (
      !claims.exp ||
      claims.exp * 1000 <= Date.now() ||
      !isProfile(claims.perfil) ||
      !user.id ||
      !user.nome ||
      !claims.sub
    ) {
      clearStoredSession()
      return null
    }
    return {
      ...user,
      email: claims.sub,
      perfil: claims.perfil,
      googleCalendarConnected: typeof user.googleCalendarConnected === 'boolean'
        ? user.googleCalendarConnected
        : localStorage.getItem(googleStorageKey(user.id)) === 'true',
    }
  } catch {
    clearStoredSession()
    return null
  }
}

function googleStorageKey(userId: string) {
  return `osmanager-google-calendar-connected-${userId}`
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(restoreSession)

  const login = useCallback(async (email: string, senha: string) => {
    const response = await api.login(email, senha)
    const claims = decodeToken(response.token)
    if (
      !isProfile(claims.perfil) ||
      claims.perfil !== response.perfil ||
      claims.sub?.toLowerCase() !== response.email.toLowerCase() ||
      !claims.exp ||
      claims.exp * 1000 <= Date.now()
    ) {
      throw new Error('O perfil retornado pelo servidor não corresponde ao token.')
    }

    const authenticatedUser: AuthUser = {
      id: response.id,
      nome: response.nome,
      email: response.email,
      perfil: claims.perfil,
      googleCalendarConnected: response.googleCalendarConnected,
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser))
    setUser(authenticatedUser)
    localStorage.setItem(googleStorageKey(response.id), String(response.googleCalendarConnected))
    return authenticatedUser
  }, [])

  const logout = useCallback(() => {
    clearStoredSession()
    setUser(null)
  }, [])

  const connectGoogleCalendar = useCallback(async () => {
    const authorizationUrl = await api.getGoogleAuthorizationUrl()
    window.location.assign(authorizationUrl)
  }, [])

  const markGoogleCalendarConnected = useCallback(() => {
    if (!user) return
    localStorage.setItem(googleStorageKey(user.id), 'true')
    const updatedUser = { ...user, googleCalendarConnected: true }
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser))
    setUser(updatedUser)
  }, [user])

  const value = useMemo(
    () => ({
      user,
      googleCalendarConnected: user?.googleCalendarConnected ?? false,
      login,
      logout,
      connectGoogleCalendar,
      markGoogleCalendarConnected,
    }),
    [user, login, logout, connectGoogleCalendar, markGoogleCalendarConnected],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
