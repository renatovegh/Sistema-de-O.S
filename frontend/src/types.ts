export type PerfilUsuario = 'ADMIN' | 'TECNICO'

export type StatusOs =
  | 'ABERTA'
  | 'EM_DESLOCAMENTO'
  | 'EM_EXECUCAO'
  | 'CONCLUIDA'
  | 'CANCELADA'

export type TipoServico =
  | 'CONSTRUCAO_MDU'
  | 'MANUTENCAO'
  | 'INSTALACAO_CLIENTE'
  | 'ATIVACAO'
  | 'VISTORIA'

export type ViabilidadeTecnica = 'VIÁVEL' | 'VIÁVEL_COM_ADEQUACAO' | 'INVIÁVEL'

export type EtapaEvidencia = 'ANTES' | 'DURANTE' | 'DEPOIS' | 'ASSINATURA'

export interface AuthResponse {
  token: string
  tokenType: string
  expiresIn: number
  id: string
  nome: string
  email: string
  perfil: PerfilUsuario
  googleCalendarConnected: boolean
}

export interface AuthUser {
  id: string
  nome: string
  email: string
  perfil: PerfilUsuario
  googleCalendarConnected: boolean
}

export interface EvidenciaFoto {
  id: string
  urlArquivo: string
  etapa: EtapaEvidencia
  dataUpload: string
}

export interface OrdemServico {
  id: number
  protocolo: string
  clienteNome: string
  clienteTelefone: string
  enderecoCompleto: string
  cep: string
  tipoServico: TipoServico
  status: StatusOs
  dataAgendamento: string | null
  dataConclusao: string | null
  observacoesGestor: string | null
  relatorioTecnico: string | null
  googleEventId: string | null
  tecnicoId: string | null
  tecnicoNome: string | null
  evidencias: EvidenciaFoto[]
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export interface Technician {
  id: string
  nome: string
  email: string
  matricula?: string | null
  telefone?: string | null
  regiao?: string | null
  ativo?: boolean
  perfil?: PerfilUsuario
  googleCalendarConnected?: boolean
  ordensAtribuidas?: number
}

export interface AdminUsuarioInput {
  nome: string
  email: string
  senha: string
  matricula?: string
  telefone?: string
  regiao?: string
}

export interface CreateOrderInput {
  clienteNome: string
  clienteTelefone: string
  enderecoCompleto: string
  cep: string
  tipoServico: TipoServico
  dataAgendamento: string
  observacoesGestor: string
  tecnicoId: string
}

export interface OrderFilters {
  status?: StatusOs
  tecnicoId?: string
  tipoServico?: TipoServico
  dataInicio?: string
  dataFim?: string
  page?: number
  size?: number
  sort?: string
}

export interface StatusCondominioInput {
  mduConstruido: boolean
  mduAtivado: boolean
  obraCivil: boolean
  inc: {
    aberto: boolean
    tipo: string
    protocolo: string
    atendente: string
  }
}

export interface EdificacaoInput {
  torresBlocos: number | null
  alas: number | null
  andares: number | null
  aptoPorAndar: number | null
  hpTotal: number | null
}

export interface MateriaisUtilizadosInput {
  abracadeiraUnhaN1Galvanizado: number | null
  anelGuiaAgsAcoCarb40mm: number | null
  caboDrop1FoLowFFig8Cinza: number | null
  caboFoCfoaSmDropFig88FoMetros: number | null
  caixaDioNapMduOsDiv184Pigtail: number | null
  caixaEntradaMduPsCeTransicaoRiser: number | null
  caixaMduGpon18SeladaComShutter: number | null
  conectorFoCampoCpoScApcFrkw: number | null
  conjuntoTuboDerivacaoFosc: number | null
  marcadorCasaPreto: number | null
  placaSinalCaboOpticoClaroTelefone: number | null
  protetorFoTermocontr45mm: number | null
  splitters: number | null
  caixaM: number | null
}

export interface ResidencialClienteInput {
  codigoContratoOuCliente: string
  ctoOuCaixaAtendimento: string
  potenciaOpticaDbm: number | null
  equipamentoInstalado: string
  dropMetros: number | null
  conectoresUtilizados: number | null
  testeVelocidadeOk: boolean
}

export interface VistoriaInput {
  viabilidadeTecnica: ViabilidadeTecnica
  pendenciasIdentificadas: string
  exigeObraCivil: boolean
}

export interface EncerrarOrdemServicoInput {
  dataInicio: string
  dataTermino: string
  contatoLocal: string
  fotosRegistradas: boolean
  relatorioResumo: string
  observacoes: string
  statusCondominio?: StatusCondominioInput
  edificacao?: EdificacaoInput
  materiaisUtilizados?: MateriaisUtilizadosInput
  distribuicaoFibras?: string[]
  etiquetas?: string[]
  residencialCliente?: ResidencialClienteInput
  vistoria?: VistoriaInput
}

export interface BaixaOsResponse {
  relatorioTecnico: string
  dadosBaixa: EncerrarOrdemServicoInput
}
