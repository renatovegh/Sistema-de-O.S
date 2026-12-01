import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type {
  AuthResponse,
  AdminUsuarioInput,
  BaixaOsResponse,
  CreateOrderInput,
  EncerrarOrdemServicoInput,
  EtapaEvidencia,
  OrderFilters,
  OrdemServico,
  PageResponse,
  StatusOs,
  Technician,
} from '../types'

export const TOKEN_STORAGE_KEY = 'osmanager-token'
export const USER_STORAGE_KEY = 'osmanager-user'

const DEVELOPMENT_API_URL = 'http://localhost:8080/api'

function resolveApiBaseUrl(configuredUrl: string | undefined): string {
  const value = configuredUrl?.trim()
  if (!value && import.meta.env.DEV) return DEVELOPMENT_API_URL
  if (!value) {
    throw new Error('VITE_API_URL precisa estar configurada no ambiente de produção.')
  }

  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('VITE_API_URL precisa ser uma URL absoluta válida.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('VITE_API_URL deve usar HTTP ou HTTPS.')
  }
  if (url.search || url.hash) {
    throw new Error('VITE_API_URL não pode conter query string ou fragmento.')
  }
  if (
    import.meta.env.PROD &&
    (url.hostname === 'localhost' || url.hostname === '127.0.0.1'
      || url.hostname === '::1' || url.hostname === '[::1]')
  ) {
    throw new Error('VITE_API_URL não pode apontar para localhost em produção.')
  }

  const path = url.pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
  url.pathname = path.toLowerCase().endsWith('/api') ? path : `${path}/api`
  return url.toString().replace(/\/+$/, '')
}

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL)

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(USER_STORAGE_KEY)
      if (window.location.pathname !== '/login') window.location.replace('/login')
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Não foi possível conectar à API. Verifique a URL do backend, a conexão e as configurações de CORS.'
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'A API demorou para responder. Tente novamente em alguns instantes.'
    }
    return error.response.data?.message || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

export const api = {
  async login(email: string, senha: string): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/login', { email, senha })
    return response.data
  },

  async listOrders(filters: OrderFilters = {}): Promise<PageResponse<OrdemServico>> {
    const response = await apiClient.get<PageResponse<OrdemServico>>('/os', { params: filters })
    return response.data
  },

  async getOrder(id: number): Promise<OrdemServico> {
    const response = await apiClient.get<OrdemServico>(`/os/${id}`)
    return response.data
  },

  async listTechnicians(): Promise<Technician[]> {
    const response = await apiClient.get<Technician[]>('/admin/usuarios/tecnicos', {
      params: { ativo: true },
    })
    return response.data
  },

  async listAdminTechnicians(filters: { nome?: string; ativo?: boolean } = {}): Promise<Technician[]> {
    const response = await apiClient.get<Technician[]>('/admin/usuarios/tecnicos', { params: filters })
    return response.data
  },

  async createTechnician(input: AdminUsuarioInput): Promise<Technician> {
    const response = await apiClient.post<Technician>('/admin/usuarios/tecnicos', input)
    return response.data
  },

  async updateUserStatus(id: string, ativo: boolean): Promise<Technician> {
    const response = await apiClient.patch<Technician>(`/admin/usuarios/${id}/status`, { ativo })
    return response.data
  },

  async updateUserProfile(id: string, perfil: 'ADMIN' | 'TECNICO'): Promise<Technician> {
    const response = await apiClient.patch<Technician>(`/admin/usuarios/${id}/perfil`, { perfil })
    return response.data
  },

  async createOrder(order: CreateOrderInput): Promise<OrdemServico> {
    const response = await apiClient.post<OrdemServico>('/os', order)
    return response.data
  },

  async updateOrderStatus(id: number, status: StatusOs): Promise<OrdemServico> {
    const response = await apiClient.patch<OrdemServico>(`/os/${id}/status`, { status })
    return response.data
  },

  async closeOrder(id: number, dataBaixa: EncerrarOrdemServicoInput): Promise<OrdemServico> {
    const response = await apiClient.post<OrdemServico>(`/os/${id}/encerrar`, dataBaixa)
    return response.data
  },

  async getOrderClosure(id: number): Promise<BaixaOsResponse> {
    const response = await apiClient.get<BaixaOsResponse>(`/os/${id}/baixa`)
    return response.data
  },

  async uploadEvidence(id: number, file: File, etapa: EtapaEvidencia): Promise<void> {
    const body = new FormData()
    body.append('file', file)
    body.append('etapa', etapa)
    await apiClient.post(`/os/${id}/evidencias`, body)
  },

  async getGoogleAuthorizationUrl(): Promise<string> {
    const response = await apiClient.get<{ authorizationUrl: string }>('/google/auth-url')
    return response.data.authorizationUrl
  },

  async completeGoogleCallback(code: string, state: string): Promise<void> {
    await apiClient.get('/google/callback', { params: { code, state } })
  },

  async downloadReport(id: number): Promise<Blob> {
    const response = await apiClient.get<Blob>(`/os/${id}/relatorio-pdf`, {
      responseType: 'blob',
    })
    return response.data
  },

  async getEvidenceImage(urlArquivo: string): Promise<Blob> {
    const imageUrl = new URL(urlArquivo, API_BASE_URL).toString()
    const response = await apiClient.get<Blob>(imageUrl, { responseType: 'blob' })
    return response.data
  },
}
