import { useState, type FormEvent, type ReactNode } from 'react'
import type {
  EncerrarOrdemServicoInput,
  EdificacaoInput,
  MateriaisUtilizadosInput,
  ResidencialClienteInput,
  StatusCondominioInput,
  TipoServico,
  VistoriaInput,
} from '../types'

const materialFields: { key: keyof MateriaisUtilizadosInput; label: string; step?: string }[] = [
  { key: 'abracadeiraUnhaN1Galvanizado', label: 'Abraçadeira unha N1 galvanizado' },
  { key: 'anelGuiaAgsAcoCarb40mm', label: 'Anel guia AGS aço carbono 40 mm' },
  { key: 'caboDrop1FoLowFFig8Cinza', label: 'Cabo drop 1 FO low F Fig. 8 cinza' },
  { key: 'caboFoCfoaSmDropFig88FoMetros', label: 'Cabo FO CFOA SM drop Fig. 8 (metros)', step: 'any' },
  { key: 'caixaDioNapMduOsDiv184Pigtail', label: 'Caixa DIO/NAP MDU OS DIV 1:8 + pigtail' },
  { key: 'caixaEntradaMduPsCeTransicaoRiser', label: 'Caixa de entrada MDU PS/CE transição riser' },
  { key: 'caixaMduGpon18SeladaComShutter', label: 'Caixa MDU GPON 1:8 selada com shutter' },
  { key: 'conectorFoCampoCpoScApcFrkw', label: 'Conector FO campo CPO SC/APC FRKW' },
  { key: 'conjuntoTuboDerivacaoFosc', label: 'Conjunto tubo derivação FOSC' },
  { key: 'marcadorCasaPreto', label: 'Marcador casa preto' },
  { key: 'placaSinalCaboOpticoClaroTelefone', label: 'Placa sinal cabo óptico Claro/Telefone' },
  { key: 'protetorFoTermocontr45mm', label: 'Protetor FO termocontrátil 45 mm' },
  { key: 'splitters', label: 'Splitters' },
  { key: 'caixaM', label: 'Caixa M' },
]

function localDateTimeValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function numberValue(value: string) {
  if (!value.trim()) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function makeMaterials(): MateriaisUtilizadosInput {
  return {
    abracadeiraUnhaN1Galvanizado: null,
    anelGuiaAgsAcoCarb40mm: null,
    caboDrop1FoLowFFig8Cinza: null,
    caboFoCfoaSmDropFig88FoMetros: null,
    caixaDioNapMduOsDiv184Pigtail: null,
    caixaEntradaMduPsCeTransicaoRiser: null,
    caixaMduGpon18SeladaComShutter: null,
    conectorFoCampoCpoScApcFrkw: null,
    conjuntoTuboDerivacaoFosc: null,
    marcadorCasaPreto: null,
    placaSinalCaboOpticoClaroTelefone: null,
    protetorFoTermocontr45mm: null,
    splitters: null,
    caixaM: null,
  }
}

function makeEdificacao(): EdificacaoInput {
  return { torresBlocos: null, alas: null, andares: null, aptoPorAndar: null, hpTotal: null }
}

function makeStatusCondominio(): StatusCondominioInput {
  return {
    mduConstruido: false,
    mduAtivado: false,
    obraCivil: false,
    inc: { aberto: false, tipo: '', protocolo: '', atendente: '' },
  }
}

function makeResidencialCliente(): ResidencialClienteInput {
  return {
    codigoContratoOuCliente: '',
    ctoOuCaixaAtendimento: '',
    potenciaOpticaDbm: null,
    equipamentoInstalado: '',
    dropMetros: null,
    conectoresUtilizados: null,
    testeVelocidadeOk: false,
  }
}

function makeVistoria(): VistoriaInput {
  return { viabilidadeTecnica: 'VIÁVEL', pendenciasIdentificadas: '', exigeObraCivil: false }
}

export function FormularioBaixaOs({
  tipoServico,
  evidenceCount,
  onSubmit,
  disabled = false,
  initialReport = '',
}: {
  tipoServico: TipoServico
  evidenceCount: number
  onSubmit: (data: EncerrarOrdemServicoInput) => Promise<void>
  disabled?: boolean
  initialReport?: string
}) {
  const [dataInicio, setDataInicio] = useState(localDateTimeValue())
  const [dataTermino, setDataTermino] = useState(localDateTimeValue())
  const [contatoLocal, setContatoLocal] = useState('')
  const [fotosRegistradas, setFotosRegistradas] = useState(evidenceCount > 0)
  const [relatorioResumo, setRelatorioResumo] = useState(initialReport)
  const [observacoes, setObservacoes] = useState('')
  const [statusCondominio, setStatusCondominio] = useState(makeStatusCondominio)
  const [edificacao, setEdificacao] = useState(makeEdificacao)
  const [materiais, setMateriais] = useState(makeMaterials)
  const [distribuicaoFibras, setDistribuicaoFibras] = useState('')
  const [etiquetas, setEtiquetas] = useState('')
  const [residencial, setResidencial] = useState(makeResidencialCliente)
  const [vistoria, setVistoria] = useState(makeVistoria)
  const [vistoriaComMdu, setVistoriaComMdu] = useState(false)
  const [validationMessage, setValidationMessage] = useState('')

  const isMdu = tipoServico === 'CONSTRUCAO_MDU' || tipoServico === 'MANUTENCAO'
  const showMdu = isMdu || (tipoServico === 'VISTORIA' && vistoriaComMdu)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationMessage('')
    if (!fotosRegistradas || evidenceCount === 0) {
      setValidationMessage('Anexe pelo menos uma foto de evidência e confirme o registro.')
      return
    }

    const data: EncerrarOrdemServicoInput = {
      dataInicio,
      dataTermino,
      contatoLocal: contatoLocal.trim(),
      fotosRegistradas,
      relatorioResumo: relatorioResumo.trim(),
      observacoes: observacoes.trim(),
    }
    if (showMdu) {
      data.statusCondominio = statusCondominio
      data.edificacao = edificacao
      data.materiaisUtilizados = materiais
      data.distribuicaoFibras = distribuicaoFibras.split('\n').map((item) => item.trim()).filter(Boolean)
      data.etiquetas = etiquetas.split('\n').map((item) => item.trim()).filter(Boolean)
    }
    if (tipoServico === 'INSTALACAO_CLIENTE' || tipoServico === 'ATIVACAO') {
      data.residencialCliente = residencial
    }
    if (tipoServico === 'VISTORIA') data.vistoria = vistoria
    await onSubmit(data)
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <section>
        <SectionHeading title="Dados do atendimento" description="Informe o período, o contato local e o resumo do serviço." />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Data e hora de início"><input required type="datetime-local" value={dataInicio} onChange={(event) => setDataInicio(event.target.value)} disabled={disabled} /></Field>
          <Field label="Data e hora de término"><input required type="datetime-local" min={dataInicio} value={dataTermino} onChange={(event) => setDataTermino(event.target.value)} disabled={disabled} /></Field>
          <Field label="Contato local (síndico, zelador ou cliente)" className="sm:col-span-2">
            <input required maxLength={160} value={contatoLocal} onChange={(event) => setContatoLocal(event.target.value)} disabled={disabled} />
          </Field>
          <Field label="Relatório resumo / serviço concluído" className="sm:col-span-2">
            <textarea required rows={5} maxLength={10000} value={relatorioResumo} onChange={(event) => setRelatorioResumo(event.target.value)} disabled={disabled} placeholder="Descreva o diagnóstico, atividades executadas e resultados." />
          </Field>
          <Field label="Observações adicionais" className="sm:col-span-2">
            <textarea rows={3} maxLength={10000} value={observacoes} onChange={(event) => setObservacoes(event.target.value)} disabled={disabled} />
          </Field>
        </div>
        <label className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <input type="checkbox" checked={fotosRegistradas} onChange={(event) => setFotosRegistradas(event.target.checked)} disabled={disabled || evidenceCount === 0} />
          Fotos de evidência registradas ({evidenceCount})
        </label>
      </section>

      {showMdu && (
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <SectionHeading title="Dados MDU" description="Status do condomínio, edificação, materiais, distribuição de fibras e etiquetas." />
          <div className="grid gap-3 sm:grid-cols-3">
            <CheckField label="MDU construído" checked={statusCondominio.mduConstruido} onChange={(value) => setStatusCondominio((current) => ({ ...current, mduConstruido: value }))} disabled={disabled} />
            <CheckField label="MDU ativado" checked={statusCondominio.mduAtivado} onChange={(value) => setStatusCondominio((current) => ({ ...current, mduAtivado: value }))} disabled={disabled} />
            <CheckField label="Obra civil" checked={statusCondominio.obraCivil} onChange={(value) => setStatusCondominio((current) => ({ ...current, obraCivil: value }))} disabled={disabled} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de INC"><input value={statusCondominio.inc.tipo} onChange={(event) => setStatusCondominio((current) => ({ ...current, inc: { ...current.inc, tipo: event.target.value } }))} disabled={disabled} /></Field>
            <Field label="Protocolo da INC"><input value={statusCondominio.inc.protocolo} onChange={(event) => setStatusCondominio((current) => ({ ...current, inc: { ...current.inc, protocolo: event.target.value } }))} disabled={disabled} /></Field>
            <Field label="Atendente da INC"><input value={statusCondominio.inc.atendente} onChange={(event) => setStatusCondominio((current) => ({ ...current, inc: { ...current.inc, atendente: event.target.value } }))} disabled={disabled} /></Field>
            <CheckField label="INC aberta" checked={statusCondominio.inc.aberto} onChange={(value) => setStatusCondominio((current) => ({ ...current, inc: { ...current.inc, aberto: value } }))} disabled={disabled} />
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold text-slate-700">Edificação</h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <NumberField label="Torres / blocos" value={edificacao.torresBlocos} onChange={(value) => setEdificacao((current) => ({ ...current, torresBlocos: value }))} disabled={disabled} />
              <NumberField label="Alas" value={edificacao.alas} onChange={(value) => setEdificacao((current) => ({ ...current, alas: value }))} disabled={disabled} />
              <NumberField label="Andares" value={edificacao.andares} onChange={(value) => setEdificacao((current) => ({ ...current, andares: value }))} disabled={disabled} />
              <NumberField label="Apartamentos por andar" value={edificacao.aptoPorAndar} onChange={(value) => setEdificacao((current) => ({ ...current, aptoPorAndar: value }))} disabled={disabled} />
              <NumberField label="HP total" value={edificacao.hpTotal} onChange={(value) => setEdificacao((current) => ({ ...current, hpTotal: value }))} disabled={disabled} />
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold text-slate-700">Materiais utilizados</h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {materialFields.map(({ key, label, step }) => (
                <NumberField key={key} label={label} value={materiais[key]} step={step} onChange={(value) => setMateriais((current) => ({ ...current, [key]: value }))} disabled={disabled} />
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Distribuição de fibras (um item por linha)">
              <textarea rows={4} value={distribuicaoFibras} onChange={(event) => setDistribuicaoFibras(event.target.value)} disabled={disabled} />
            </Field>
            <Field label="Etiquetas (uma por linha)">
              <textarea rows={4} value={etiquetas} onChange={(event) => setEtiquetas(event.target.value)} disabled={disabled} />
            </Field>
          </div>
        </section>
      )}

      {tipoServico === 'VISTORIA' && (
        <section className="space-y-4 rounded-2xl border border-slate-200 p-4 sm:p-5">
          <SectionHeading title="Vistoria técnica" description="Registre viabilidade e pendências do local." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Viabilidade técnica">
              <select value={vistoria.viabilidadeTecnica} onChange={(event) => setVistoria((current) => ({ ...current, viabilidadeTecnica: event.target.value as VistoriaInput['viabilidadeTecnica'] }))} disabled={disabled}>
                <option value="VIÁVEL">Viável</option>
                <option value="VIÁVEL_COM_ADEQUACAO">Viável com adequação</option>
                <option value="INVIÁVEL">Inviável</option>
              </select>
            </Field>
            <CheckField label="Exige obra civil" checked={vistoria.exigeObraCivil} onChange={(value) => setVistoria((current) => ({ ...current, exigeObraCivil: value }))} disabled={disabled} />
            <Field label="Pendências identificadas" className="sm:col-span-2">
              <textarea rows={3} maxLength={5000} value={vistoria.pendenciasIdentificadas} onChange={(event) => setVistoria((current) => ({ ...current, pendenciasIdentificadas: event.target.value }))} disabled={disabled} />
            </Field>
          </div>
          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={vistoriaComMdu} onChange={(event) => setVistoriaComMdu(event.target.checked)} disabled={disabled} />
            Incluir bloco opcional de dados MDU
          </label>
        </section>
      )}

      {(tipoServico === 'INSTALACAO_CLIENTE' || tipoServico === 'ATIVACAO') && (
        <section className="space-y-4 rounded-2xl border border-slate-200 p-4 sm:p-5">
          <SectionHeading title="Instalação residencial / ativação" description="Informe os dados do contrato, ponto de atendimento e testes." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Código do contrato ou cliente"><input value={residencial.codigoContratoOuCliente} onChange={(event) => setResidencial((current) => ({ ...current, codigoContratoOuCliente: event.target.value }))} disabled={disabled} /></Field>
            <Field label="CTO ou caixa de atendimento"><input value={residencial.ctoOuCaixaAtendimento} onChange={(event) => setResidencial((current) => ({ ...current, ctoOuCaixaAtendimento: event.target.value }))} disabled={disabled} /></Field>
            <NumberField label="Potência óptica (dBm)" value={residencial.potenciaOpticaDbm} step="any" onChange={(value) => setResidencial((current) => ({ ...current, potenciaOpticaDbm: value }))} disabled={disabled} />
            <Field label="Equipamento instalado">
              <select value={residencial.equipamentoInstalado} onChange={(event) => setResidencial((current) => ({ ...current, equipamentoInstalado: event.target.value }))} disabled={disabled}>
                <option value="">Selecione</option>
                <option value="ONT">ONT</option>
                <option value="ONU">ONU</option>
                <option value="ROTEADOR">Roteador</option>
              </select>
            </Field>
            <NumberField label="Drop (metros)" value={residencial.dropMetros} onChange={(value) => setResidencial((current) => ({ ...current, dropMetros: value }))} disabled={disabled} />
            <NumberField label="Conectores utilizados" value={residencial.conectoresUtilizados} onChange={(value) => setResidencial((current) => ({ ...current, conectoresUtilizados: value }))} disabled={disabled} />
            <CheckField label="Teste de velocidade OK" checked={residencial.testeVelocidadeOk} onChange={(value) => setResidencial((current) => ({ ...current, testeVelocidadeOk: value }))} disabled={disabled} />
          </div>
        </section>
      )}

      {validationMessage && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{validationMessage}</p>}
      {!disabled && (
        <button type="submit" className="min-h-12 w-full rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700 sm:w-auto">
          Finalizar OS e sincronizar Agenda
        </button>
      )}
    </form>
  )
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return <div><h3 className="font-display text-base font-bold text-ink">{title}</h3><p className="mt-1 text-xs text-slate-500">{description}</p></div>
}

function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  )
}

function NumberField({
  label,
  value,
  onChange,
  disabled,
  step = '1',
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  disabled: boolean
  step?: string
}) {
  return (
    <Field label={label}>
      <input type="number" min="0" step={step} value={value ?? ''} onChange={(event) => onChange(numberValue(event.target.value))} disabled={disabled} />
    </Field>
  )
}

function CheckField({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled: boolean }) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-xs font-semibold text-slate-600">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} disabled={disabled} />
      {label}
    </label>
  )
}
