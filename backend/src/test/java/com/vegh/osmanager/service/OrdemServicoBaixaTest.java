package com.vegh.osmanager.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegh.osmanager.dto.os.EncerrarOrdemServicoRequest;
import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import com.vegh.osmanager.model.enums.ViabilidadeTecnica;
import com.vegh.osmanager.repository.EvidenciaFotoRepository;
import com.vegh.osmanager.repository.OrdemServicoRepository;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrdemServicoBaixaTest {
    @Mock private OrdemServicoRepository ordens;
    @Mock private EvidenciaFotoRepository evidencias;
    @Mock private UsuarioRepository usuarios;
    @Mock private GoogleCalendarService googleCalendarService;
    @Mock private FileStorageService fileStorageService;
    @Mock private PdfReportService pdfReportService;

    private OrdemServicoService service;
    private OrdemServico ordem;
    private Usuario admin;

    @BeforeEach
    void setUp() {
        service = new OrdemServicoService(
            ordens,
            evidencias,
            usuarios,
            googleCalendarService,
            fileStorageService,
            pdfReportService,
            new ObjectMapper().findAndRegisterModules()
        );
        ordem = new OrdemServico();
        ordem.setId(42L);
        ordem.setProtocolo("OS-42");
        ordem.setTipoServico(TipoServico.CONSTRUCAO_MDU);
        ordem.setStatus(StatusOs.EM_EXECUCAO);
        admin = new Usuario("Admin", "admin@example.com", "encoded", PerfilUsuario.ADMIN);
        when(ordens.findById(42L)).thenReturn(Optional.of(ordem));
        when(evidencias.countByOrdemServicoId(42L)).thenReturn(1L);
    }

    @Test
    void persistsStructuredMduPayloadAndReadableSummaryWhenClosing() {
        EncerrarOrdemServicoRequest request = validMduRequest();

        service.encerrar(42L, request, admin);

        assertThat(ordem.getStatus()).isEqualTo(StatusOs.CONCLUIDA);
        assertThat(ordem.getDataConclusao()).isNotNull();
        assertThat(ordem.getRelatorioTecnico())
            .contains("Resumo: Fibra instalada e potência validada.")
            .contains("Contato local: Síndico")
            .contains("INC: Aberta")
            .contains("Protocolo da INC: INC-123")
            .contains("Distribuição de fibras: Torre A - 1º ao 4º andar")
            .contains("Cabo FO CFOA SM drop Fig. 8 (m): 125.5");
        assertThat(ordem.getDadosBaixaJson())
            .contains("\"mduConstruido\":true")
            .contains("\"distribuicaoFibras\":[\"Torre A - 1º ao 4º andar\"]");
        verify(googleCalendarService).atualizarEventoConcluido(ordem);
    }

    @Test
    void acceptsMaintenanceWithMduBlock() {
        ordem.setTipoServico(TipoServico.MANUTENCAO);

        service.encerrar(42L, validMduRequest(), admin);

        assertThat(ordem.getStatus()).isEqualTo(StatusOs.CONCLUIDA);
        assertThat(ordem.getRelatorioTecnico()).contains("INC: Aberta");
    }

    @Test
    void acceptsBothResidentialServiceTypes() {
        for (TipoServico tipo : new TipoServico[] {TipoServico.INSTALACAO_CLIENTE, TipoServico.ATIVACAO}) {
            ordem.setTipoServico(tipo);
            ordem.setStatus(StatusOs.EM_EXECUCAO);

            service.encerrar(42L, validResidentialRequest(), admin);

            assertThat(ordem.getStatus()).isEqualTo(StatusOs.CONCLUIDA);
            assertThat(ordem.getRelatorioTecnico())
                .contains("CTO/caixa de atendimento: CTO-22")
                .contains("Teste de velocidade OK: Sim");
        }
    }

    @Test
    void acceptsVistoriaAndIncludesNetworkPendingAndOptionalMduData() {
        ordem.setTipoServico(TipoServico.VISTORIA);

        service.encerrar(42L, validVistoriaRequest(true), admin);

        assertThat(ordem.getStatus()).isEqualTo(StatusOs.CONCLUIDA);
        assertThat(ordem.getRelatorioTecnico())
            .contains("Viabilidade técnica: VIÁVEL")
            .contains("Pendências identificadas: Aguardar adequação da rede de fibra.")
            .contains("Distribuição de fibras: Bloco B - prumada 2");
    }

    @Test
    void acceptsVistoriaWithoutOptionalMduBlock() {
        ordem.setTipoServico(TipoServico.VISTORIA);

        service.encerrar(42L, validVistoriaRequest(false), admin);

        assertThat(ordem.getStatus()).isEqualTo(StatusOs.CONCLUIDA);
        assertThat(ordem.getRelatorioTecnico())
            .contains("Viabilidade técnica: VIÁVEL")
            .contains("Pendências identificadas: Aguardar adequação da rede de fibra.")
            .doesNotContain("MDU construído");
    }

    @Test
    void adminCanReadBackCompleteStructuredClosurePayload() {
        service.encerrar(42L, validMduRequest(), admin);

        var result = service.buscarBaixa(42L);

        assertThat(result.dadosBaixa().statusCondominio().inc().protocolo()).isEqualTo("INC-123");
        assertThat(result.dadosBaixa().materiaisUtilizados().caboFoCfoaSmDropFig88FoMetros())
            .isEqualByComparingTo("125.5");
        assertThat(result.dadosBaixa().distribuicaoFibras()).containsExactly("Torre A - 1º ao 4º andar");
        assertThat(result.relatorioTecnico()).contains("INC: Aberta");
    }

    @Test
    void rejectsClosingWithMissingServiceSpecificBlock() {
        ordem.setTipoServico(TipoServico.ATIVACAO);
        EncerrarOrdemServicoRequest request = new EncerrarOrdemServicoRequest(
            LocalDateTime.now().minusHours(1),
            LocalDateTime.now(),
            "Cliente",
            true,
            "Ativação concluída",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null
        );

        assertThatThrownBy(() -> service.encerrar(42L, request, admin))
            .isInstanceOf(ResponseStatusException.class)
            .hasMessageContaining("dados da instalação residencial");
        assertThat(ordem.getStatus()).isEqualTo(StatusOs.EM_EXECUCAO);
    }

    private EncerrarOrdemServicoRequest validMduRequest() {
        return new EncerrarOrdemServicoRequest(
            LocalDateTime.of(2026, 5, 1, 8, 0),
            LocalDateTime.of(2026, 5, 1, 13, 30),
            "Síndico",
            true,
            "Fibra instalada e potência validada.",
            null,
            "Nenhuma pendência.",
            new EncerrarOrdemServicoRequest.StatusCondominio(
                true,
                true,
                false,
                new EncerrarOrdemServicoRequest.Inc(true, "Fibra", "INC-123", "Marina")
            ),
            new EncerrarOrdemServicoRequest.Edificacao(2, 1, 8, 4, 64),
            new EncerrarOrdemServicoRequest.MateriaisUtilizados(
                2, 1, 50, new java.math.BigDecimal("125.5"), 1, 1, 1, 8, 2, 4, 1, 2, 8, 1
            ),
            java.util.List.of("Torre A - 1º ao 4º andar"),
            java.util.List.of("FO-01"),
            null,
            null
        );
    }

    private EncerrarOrdemServicoRequest validResidentialRequest() {
        return new EncerrarOrdemServicoRequest(
            LocalDateTime.of(2026, 5, 1, 8, 0),
            LocalDateTime.of(2026, 5, 1, 10, 0),
            "Cliente",
            true,
            "Equipamento configurado e validado.",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            new EncerrarOrdemServicoRequest.ResidencialCliente(
                "CONTRATO-42", "CTO-22", -18.5, "ONT", 35, 2, true
            ),
            null
        );
    }

    private EncerrarOrdemServicoRequest validVistoriaRequest(boolean includeMdu) {
        return new EncerrarOrdemServicoRequest(
            LocalDateTime.of(2026, 5, 1, 8, 0),
            LocalDateTime.of(2026, 5, 1, 9, 0),
            "Zelador",
            true,
            "Vistoria realizada.",
            null,
            null,
            includeMdu ? validMduRequest().statusCondominio() : null,
            includeMdu ? validMduRequest().edificacao() : null,
            includeMdu ? validMduRequest().materiaisUtilizados() : null,
            includeMdu ? java.util.List.of("Bloco B - prumada 2") : null,
            null,
            null,
            new EncerrarOrdemServicoRequest.DadosVistoria(
                ViabilidadeTecnica.VIÁVEL,
                "Aguardar adequação da rede de fibra.",
                true
            )
        );
    }
}
