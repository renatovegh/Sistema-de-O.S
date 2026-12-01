package com.vegh.osmanager.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegh.osmanager.dto.os.AtualizarStatusOsRequest;
import com.vegh.osmanager.dto.os.AtribuirTecnicoRequest;
import com.vegh.osmanager.dto.os.BaixaOsResponse;
import com.vegh.osmanager.dto.os.CriarOrdemServicoRequest;
import com.vegh.osmanager.dto.os.EvidenciaFotoResponse;
import com.vegh.osmanager.dto.os.EncerrarOrdemServicoRequest;
import com.vegh.osmanager.dto.os.OrdemServicoResponse;
import com.vegh.osmanager.exception.RecursoNaoEncontradoException;
import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.EvidenciaFoto;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.EtapaEvidencia;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import com.vegh.osmanager.repository.OrdemServicoRepository;
import com.vegh.osmanager.repository.OrdemServicoSpecification;
import com.vegh.osmanager.repository.EvidenciaFotoRepository;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class OrdemServicoService {
    private final OrdemServicoRepository ordens;
    private final EvidenciaFotoRepository evidencias;
    private final UsuarioRepository usuarios;
    private final GoogleCalendarService googleCalendarService;
    private final FileStorageService fileStorageService;
    private final PdfReportService pdfReportService;
    private final ObjectMapper objectMapper;

    public OrdemServicoService(
        OrdemServicoRepository ordens,
        EvidenciaFotoRepository evidencias,
        UsuarioRepository usuarios,
        GoogleCalendarService googleCalendarService,
        FileStorageService fileStorageService,
        PdfReportService pdfReportService,
        ObjectMapper objectMapper
    ) {
        this.ordens = ordens;
        this.evidencias = evidencias;
        this.usuarios = usuarios;
        this.googleCalendarService = googleCalendarService;
        this.fileStorageService = fileStorageService;
        this.pdfReportService = pdfReportService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public Page<OrdemServicoResponse> listar(
        Usuario solicitante,
        StatusOs status,
        UUID tecnicoId,
        TipoServico tipoServico,
        LocalDateTime dataInicio,
        LocalDateTime dataFim,
        Pageable pageable
    ) {
        if (dataInicio != null && dataFim != null && dataInicio.isAfter(dataFim)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "dataInicio deve ser anterior a dataFim.");
        }
        UUID tecnicoEfetivo = solicitante.getPerfil() == PerfilUsuario.ADMIN
            ? tecnicoId
            : solicitante.getId();
        return ordens.findAll(
                OrdemServicoSpecification.comFiltros(status, tecnicoEfetivo, tipoServico, dataInicio, dataFim),
                pageable
            )
            .map(OrdemServicoResponse::from);
    }

    @Transactional(readOnly = true)
    public OrdemServicoResponse buscar(Long id, Usuario solicitante) {
        OrdemServico ordem = buscarEntidadeVisivel(id, solicitante);
        return OrdemServicoResponse.from(ordem);
    }

    @Transactional
    public EvidenciaFotoResponse adicionarEvidencia(
        Long ordemId,
        MultipartFile file,
        EtapaEvidencia etapa,
        Usuario solicitante
    ) {
        OrdemServico ordem = buscarEntidadeVisivel(ordemId, solicitante);
        if (ordem.getStatus() == StatusOs.CONCLUIDA || ordem.getStatus() == StatusOs.CANCELADA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não é possível anexar evidências a uma OS finalizada.");
        }
        String urlArquivo;
        try {
            urlArquivo = fileStorageService.store(file);
        } catch (IOException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível salvar a evidência.", exception);
        }
        EvidenciaFoto evidencia = evidencias.save(new EvidenciaFoto(urlArquivo, etapa, ordem));
        return new EvidenciaFotoResponse(
            evidencia.getId(), evidencia.getUrlArquivo(), evidencia.getEtapa(), evidencia.getDataUpload());
    }

    @Transactional(readOnly = true)
    public byte[] gerarRelatorioPdf(Long ordemId, Usuario solicitante) {
        return pdfReportService.gerar(buscarEntidadeVisivel(ordemId, solicitante));
    }

    @Transactional
    public OrdemServicoResponse criar(CriarOrdemServicoRequest request) {
        OrdemServico ordem = new OrdemServico();
        ordem.setClienteNome(request.clienteNome().trim());
        ordem.setClienteTelefone(request.clienteTelefone().trim());
        ordem.setEnderecoCompleto(request.enderecoCompleto().trim());
        ordem.setCep(request.cep().replace("-", "").trim());
        ordem.setTipoServico(request.tipoServico());
        ordem.setDataAgendamento(request.dataAgendamento());
        ordem.setObservacoesGestor(request.observacoesGestor());
        if (request.tecnicoId() != null) {
            ordem.setTecnico(buscarTecnico(request.tecnicoId()));
        }
        OrdemServico salva = ordens.save(ordem);
        googleCalendarService.criarEventoAgenda(salva).ifPresent(salva::setGoogleEventId);
        return OrdemServicoResponse.from(ordens.save(salva));
    }

    @Transactional
    public OrdemServicoResponse atribuirTecnico(Long ordemId, AtribuirTecnicoRequest request) {
        OrdemServico ordem = buscarOrdem(ordemId);
        Usuario novoTecnico = buscarTecnico(request.tecnicoId());
        if (ordem.getGoogleEventId() != null && ordem.getTecnico() != null
            && !ordem.getTecnico().getId().equals(novoTecnico.getId())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "A OS já tem um evento Google e não pode ser reatribuída.");
        }
        ordem.setTecnico(novoTecnico);
        if (ordem.getGoogleEventId() == null) {
            googleCalendarService.criarEventoAgenda(ordem).ifPresent(ordem::setGoogleEventId);
        }
        return OrdemServicoResponse.from(ordens.save(ordem));
    }

    @Transactional
    public OrdemServicoResponse atualizarStatus(
        Long ordemId,
        AtualizarStatusOsRequest request,
        Usuario solicitante
    ) {
        OrdemServico ordem = buscarEntidadeVisivel(ordemId, solicitante);
        if (ordem.getStatus() == StatusOs.CONCLUIDA || ordem.getStatus() == StatusOs.CANCELADA) {
            if (ordem.getStatus() != request.status()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A OS já está em estado final.");
            }
        }
        if (request.status() == StatusOs.CONCLUIDA) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Use o endpoint /encerrar para concluir a OS.");
        }

        ordem.setStatus(request.status());
        if (request.relatorioTecnico() != null) {
            ordem.setRelatorioTecnico(request.relatorioTecnico().trim());
        }
        ordem.setDataConclusao(null);
        return OrdemServicoResponse.from(ordem);
    }

    @Transactional
    public OrdemServicoResponse encerrar(
        Long ordemId,
        EncerrarOrdemServicoRequest request,
        Usuario solicitante
    ) {
        OrdemServico ordem = buscarEntidadeVisivel(ordemId, solicitante);
        if (ordem.getStatus() == StatusOs.CONCLUIDA || ordem.getStatus() == StatusOs.CANCELADA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A OS já está em estado final.");
        }
        if (evidencias.countByOrdemServicoId(ordemId) == 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Adicione ao menos uma evidência antes de encerrar a OS.");
        }
        validarBaixa(ordem.getTipoServico(), request);

        String dadosBaixaJson;
        try {
            dadosBaixaJson = objectMapper.writeValueAsString(request);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível registrar os dados estruturados da baixa.", exception);
        }
        String relatorioTecnico = gerarResumoTecnico(request);
        ordem.setDadosBaixaJson(dadosBaixaJson);
        ordem.setRelatorioTecnico(relatorioTecnico);
        ordem.setStatus(StatusOs.CONCLUIDA);
        ordem.setDataConclusao(LocalDateTime.now());
        googleCalendarService.atualizarEventoConcluido(ordem);
        return OrdemServicoResponse.from(ordem);
    }

    @Transactional(readOnly = true)
    public BaixaOsResponse buscarBaixa(Long ordemId) {
        OrdemServico ordem = buscarOrdem(ordemId);
        if (ordem.getStatus() != StatusOs.CONCLUIDA || ordem.getDadosBaixaJson() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "A baixa estruturada ainda não está disponível.");
        }
        try {
            EncerrarOrdemServicoRequest dadosBaixa = objectMapper.readValue(
                ordem.getDadosBaixaJson(), EncerrarOrdemServicoRequest.class);
            return new BaixaOsResponse(ordem.getRelatorioTecnico(), dadosBaixa);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível ler os dados estruturados da baixa.", exception);
        }
    }

    private OrdemServico buscarEntidadeVisivel(Long id, Usuario solicitante) {
        return solicitante.getPerfil() == PerfilUsuario.ADMIN
            ? buscarOrdem(id)
            : ordens.findByIdAndTecnicoId(id, solicitante.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Ordem de serviço"));
    }

    private OrdemServico buscarOrdem(Long id) {
        return ordens.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Ordem de serviço"));
    }

    private Usuario buscarTecnico(UUID tecnicoId) {
        Usuario tecnico = usuarios.findById(tecnicoId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Técnico"));
        if (tecnico.getPerfil() != PerfilUsuario.TECNICO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O usuário informado não é um técnico.");
        }
        if (!tecnico.isAtivo()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O técnico informado está inativo.");
        }
        return tecnico;
    }

    private void validarBaixa(TipoServico tipoServico, EncerrarOrdemServicoRequest request) {
        if (request.dataTermino().isBefore(request.dataInicio())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "dataTermino deve ser igual ou posterior a dataInicio.");
        }
        if (request.contatoLocal() == null || request.contatoLocal().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o contato local.");
        }
        if (!Boolean.TRUE.equals(request.fotosRegistradas())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Confirme o registro das fotos de evidência.");
        }
        if (!StringUtils.hasText(request.relatorioResumo()) && !StringUtils.hasText(request.concluido())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o resumo do serviço concluído.");
        }

        switch (tipoServico) {
            case CONSTRUCAO_MDU, MANUTENCAO -> validarBlocoMdu(request);
            case INSTALACAO_CLIENTE, ATIVACAO -> validarBlocoResidencial(request);
            case VISTORIA -> {
                validarBlocoVistoria(request);
                if (possuiDadosMdu(request)) {
                    validarBlocoMdu(request);
                }
            }
        }
    }

    private void validarBlocoMdu(EncerrarOrdemServicoRequest request) {
        if (request.statusCondominio() == null
            || request.edificacao() == null
            || request.materiaisUtilizados() == null
            || request.statusCondominio().inc() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Preencha os dados de condomínio, edificação e materiais da baixa MDU.");
        }
    }

    private void validarBlocoResidencial(EncerrarOrdemServicoRequest request) {
        if (request.residencialCliente() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Preencha os dados da instalação residencial ou ativação.");
        }
    }

    private void validarBlocoVistoria(EncerrarOrdemServicoRequest request) {
        if (request.vistoria() == null || request.vistoria().viabilidadeTecnica() == null
            || request.vistoria().exigeObraCivil() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Preencha os dados da vistoria técnica.");
        }
    }

    private boolean possuiDadosMdu(EncerrarOrdemServicoRequest request) {
        return request.statusCondominio() != null
            || request.edificacao() != null
            || request.materiaisUtilizados() != null
            || request.distribuicaoFibras() != null
            || request.etiquetas() != null;
    }

    private String gerarResumoTecnico(EncerrarOrdemServicoRequest request) {
        StringBuilder resumo = new StringBuilder();
        String descricao = StringUtils.hasText(request.relatorioResumo())
            ? request.relatorioResumo().trim()
            : request.concluido().trim();
        resumo.append("Resumo: ").append(descricao)
            .append("\nContato local: ").append(request.contatoLocal().trim())
            .append("\nInício: ").append(request.dataInicio())
            .append("\nTérmino: ").append(request.dataTermino());
        appendLine(resumo, "Observações", request.observacoes());

        EncerrarOrdemServicoRequest.StatusCondominio status = request.statusCondominio();
        if (status != null) {
            appendLine(resumo, "MDU construído", simNao(status.mduConstruido()));
            appendLine(resumo, "MDU ativado", simNao(status.mduAtivado()));
            appendLine(resumo, "Obra civil", simNao(status.obraCivil()));
            EncerrarOrdemServicoRequest.Inc inc = status.inc();
            if (inc != null) {
                appendLine(resumo, "INC", Boolean.TRUE.equals(inc.aberto()) ? "Aberta" : "Não aberta");
                if (Boolean.TRUE.equals(inc.aberto())) {
                    appendLine(resumo, "Tipo de INC", inc.tipo());
                    appendLine(resumo, "Protocolo da INC", inc.protocolo());
                    appendLine(resumo, "Atendente da INC", inc.atendente());
                }
            }
        }

        EncerrarOrdemServicoRequest.Edificacao edificacao = request.edificacao();
        if (edificacao != null) {
            appendLine(resumo, "Torres/blocos", edificacao.torresBlocos());
            appendLine(resumo, "Alas", edificacao.alas());
            appendLine(resumo, "Andares", edificacao.andares());
            appendLine(resumo, "Apartamentos por andar", edificacao.aptoPorAndar());
            appendLine(resumo, "HP total", edificacao.hpTotal());
        }

        EncerrarOrdemServicoRequest.MateriaisUtilizados materiais = request.materiaisUtilizados();
        if (materiais != null) {
            appendLine(resumo, "Abraçadeira unha N1 galvanizado", materiais.abracadeiraUnhaN1Galvanizado());
            appendLine(resumo, "Anel guia AGS aço carbono 40 mm", materiais.anelGuiaAgsAcoCarb40mm());
            appendLine(resumo, "Cabo drop 1 FO low F Fig. 8 cinza", materiais.caboDrop1FoLowFFig8Cinza());
            appendLine(resumo, "Cabo FO CFOA SM drop Fig. 8 (m)", materiais.caboFoCfoaSmDropFig88FoMetros());
            appendLine(resumo, "Caixa DIO/NAP MDU OS DIV 1:8 + pigtail", materiais.caixaDioNapMduOsDiv184Pigtail());
            appendLine(resumo, "Caixa entrada MDU PS/CE transição riser", materiais.caixaEntradaMduPsCeTransicaoRiser());
            appendLine(resumo, "Caixa MDU GPON 1:8 selada com shutter", materiais.caixaMduGpon18SeladaComShutter());
            appendLine(resumo, "Conector FO campo CPO SC/APC FRKW", materiais.conectorFoCampoCpoScApcFrkw());
            appendLine(resumo, "Conjunto tubo derivação FOSC", materiais.conjuntoTuboDerivacaoFosc());
            appendLine(resumo, "Marcador casa preto", materiais.marcadorCasaPreto());
            appendLine(resumo, "Placa sinal cabo óptico Claro/Telefone", materiais.placaSinalCaboOpticoClaroTelefone());
            appendLine(resumo, "Protetor FO termocontrátil 45 mm", materiais.protetorFoTermocontr45mm());
            appendLine(resumo, "Splitters", materiais.splitters());
            appendLine(resumo, "Caixa M", materiais.caixaM());
        }
        appendList(resumo, "Distribuição de fibras", request.distribuicaoFibras());
        appendList(resumo, "Etiquetas", request.etiquetas());

        EncerrarOrdemServicoRequest.ResidencialCliente residencial = request.residencialCliente();
        if (residencial != null) {
            appendLine(resumo, "Código contrato/cliente", residencial.codigoContratoOuCliente());
            appendLine(resumo, "CTO/caixa de atendimento", residencial.ctoOuCaixaAtendimento());
            appendLine(resumo, "Potência óptica (dBm)", residencial.potenciaOpticaDbm());
            appendLine(resumo, "Equipamento instalado", residencial.equipamentoInstalado());
            appendLine(resumo, "Drop (m)", residencial.dropMetros());
            appendLine(resumo, "Conectores utilizados", residencial.conectoresUtilizados());
            appendLine(resumo, "Teste de velocidade OK", simNao(residencial.testeVelocidadeOk()));
        }

        EncerrarOrdemServicoRequest.DadosVistoria vistoria = request.vistoria();
        if (vistoria != null) {
            appendLine(resumo, "Viabilidade técnica",
                vistoria.viabilidadeTecnica() == null ? null : vistoria.viabilidadeTecnica().name().replace('_', ' '));
            appendLine(resumo, "Pendências identificadas", vistoria.pendenciasIdentificadas());
            appendLine(resumo, "Exige obra civil", simNao(vistoria.exigeObraCivil()));
        }
        return resumo.toString();
    }

    private void appendLine(StringBuilder target, String label, Object value) {
        if (value != null && (!(value instanceof String text) || StringUtils.hasText(text))) {
            target.append('\n').append(label).append(": ").append(value);
        }
    }

    private void appendList(StringBuilder target, String label, java.util.List<String> values) {
        if (values != null && !values.isEmpty()) {
            appendLine(target, label, String.join(", ", values));
        }
    }

    private String simNao(Boolean value) {
        if (value == null) {
            return null;
        }
        return value ? "Sim" : "Não";
    }
}
