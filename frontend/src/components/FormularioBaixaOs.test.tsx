// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FormularioBaixaOs } from './FormularioBaixaOs'

afterEach(cleanup)

describe('FormularioBaixaOs', () => {
  it('submits the MDU block for construction and maintenance orders', async () => {
    for (const tipoServico of ['CONSTRUCAO_MDU', 'MANUTENCAO'] as const) {
      const onSubmit = vi.fn().mockResolvedValue(undefined)
      const { unmount } = render(
        <FormularioBaixaOs tipoServico={tipoServico} evidenceCount={1} onSubmit={onSubmit} />,
      )

      fireEvent.change(screen.getByLabelText('Contato local (síndico, zelador ou cliente)'), {
        target: { value: 'Síndico' },
      })
      fireEvent.change(screen.getByLabelText('Relatório resumo / serviço concluído'), {
        target: { value: 'Fibra instalada' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Finalizar OS e sincronizar Agenda' }))

      await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
      expect(onSubmit.mock.calls[0][0]).toMatchObject({
        fotosRegistradas: true,
        statusCondominio: { inc: { aberto: false } },
        edificacao: { torresBlocos: null },
        materiaisUtilizados: { caboFoCfoaSmDropFig88FoMetros: null },
        distribuicaoFibras: [],
        etiquetas: [],
      })
      unmount()
    }
  })

  it('shows residential fields without the MDU block for activation', () => {
    render(
      <FormularioBaixaOs tipoServico="ATIVACAO" evidenceCount={1} onSubmit={vi.fn()} />,
    )

    expect(screen.getByLabelText('CTO ou caixa de atendimento')).toBeTruthy()
    expect(screen.getByLabelText('Potência óptica (dBm)')).toBeTruthy()
    expect(screen.queryByLabelText('Torres / blocos')).toBeNull()
  })

  it('makes the MDU block optional for vistoria', () => {
    render(
      <FormularioBaixaOs tipoServico="VISTORIA" evidenceCount={1} onSubmit={vi.fn()} />,
    )

    expect(screen.getByLabelText('Viabilidade técnica')).toBeTruthy()
    expect(screen.queryByLabelText('Torres / blocos')).toBeNull()
    fireEvent.click(screen.getByLabelText('Incluir bloco opcional de dados MDU'))
    expect(screen.getByLabelText('Torres / blocos')).toBeTruthy()
  })

  it('uses integer steps for counts and decimal steps for measurements', () => {
    const { unmount } = render(
      <FormularioBaixaOs tipoServico="CONSTRUCAO_MDU" evidenceCount={1} onSubmit={vi.fn()} />,
    )

    expect(screen.getByLabelText('Abraçadeira unha N1 galvanizado').getAttribute('step')).toBe('1')
    expect(screen.getByLabelText('Cabo FO CFOA SM drop Fig. 8 (metros)').getAttribute('step')).toBe('any')
    unmount()

    render(
      <FormularioBaixaOs tipoServico="INSTALACAO_CLIENTE" evidenceCount={1} onSubmit={vi.fn()} />,
    )
    expect(screen.getByLabelText('Potência óptica (dBm)').getAttribute('step')).toBe('any')
    expect(screen.getByLabelText('Drop (metros)').getAttribute('step')).toBe('1')
  })
})
