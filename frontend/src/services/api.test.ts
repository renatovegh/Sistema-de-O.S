// @vitest-environment jsdom
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { apiClient, getApiErrorMessage, TOKEN_STORAGE_KEY } from './api'

afterEach(() => {
  localStorage.clear()
})

describe('API client configuration', () => {
  it('uses the normalized API prefix and a cold-start-friendly timeout', () => {
    expect(apiClient.defaults.baseURL?.endsWith('/api')).toBe(true)
    expect(apiClient.defaults.baseURL?.includes('//api')).toBe(false)
    expect(apiClient.defaults.timeout).toBe(45000)
  })

  it('keeps the session on transient network failures and reports a useful message', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'still-valid-token')
    const adapter = (config: InternalAxiosRequestConfig) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config, {}))

    await expect(apiClient.get('/os', { adapter })).rejects.toMatchObject({ code: 'ERR_NETWORK' })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('still-valid-token')
    expect(getApiErrorMessage(
      new AxiosError('Network Error', 'ERR_NETWORK'),
      'Erro desconhecido',
    )).toContain('Verifique a URL do backend')
  })
})
