package com.vegh.osmanager.dto.os;

import com.vegh.osmanager.model.enums.ViabilidadeTecnica;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EncerrarOrdemServicoRequest(
    @NotNull LocalDateTime dataInicio,
    @NotNull LocalDateTime dataTermino,
    @NotBlank @Size(max = 160) String contatoLocal,
    @NotNull Boolean fotosRegistradas,
    @Size(max = 10000) String relatorioResumo,
    @Size(max = 10000) String concluido,
    @Size(max = 10000) String observacoes,
    @Valid StatusCondominio statusCondominio,
    @Valid Edificacao edificacao,
    @Valid MateriaisUtilizados materiaisUtilizados,
    List<@Size(max = 200) String> distribuicaoFibras,
    List<@Size(max = 200) String> etiquetas,
    @Valid ResidencialCliente residencialCliente,
    @Valid DadosVistoria vistoria
) {
    public record StatusCondominio(
        @NotNull Boolean mduConstruido,
        @NotNull Boolean mduAtivado,
        @NotNull Boolean obraCivil,
        @Valid Inc inc
    ) {
    }

    public record Inc(
        @NotNull Boolean aberto,
        @Size(max = 120) String tipo,
        @Size(max = 120) String protocolo,
        @Size(max = 120) String atendente
    ) {
    }

    public record Edificacao(
        @PositiveOrZero Integer torresBlocos,
        @PositiveOrZero Integer alas,
        @PositiveOrZero Integer andares,
        @PositiveOrZero Integer aptoPorAndar,
        @PositiveOrZero Integer hpTotal
    ) {
    }

    public record MateriaisUtilizados(
        @PositiveOrZero Integer abracadeiraUnhaN1Galvanizado,
        @PositiveOrZero Integer anelGuiaAgsAcoCarb40mm,
        @PositiveOrZero Integer caboDrop1FoLowFFig8Cinza,
        @PositiveOrZero BigDecimal caboFoCfoaSmDropFig88FoMetros,
        @PositiveOrZero Integer caixaDioNapMduOsDiv184Pigtail,
        @PositiveOrZero Integer caixaEntradaMduPsCeTransicaoRiser,
        @PositiveOrZero Integer caixaMduGpon18SeladaComShutter,
        @PositiveOrZero Integer conectorFoCampoCpoScApcFrkw,
        @PositiveOrZero Integer conjuntoTuboDerivacaoFosc,
        @PositiveOrZero Integer marcadorCasaPreto,
        @PositiveOrZero Integer placaSinalCaboOpticoClaroTelefone,
        @PositiveOrZero Integer protetorFoTermocontr45mm,
        @PositiveOrZero Integer splitters,
        @PositiveOrZero Integer caixaM
    ) {
    }

    public record ResidencialCliente(
        @Size(max = 120) String codigoContratoOuCliente,
        @Size(max = 120) String ctoOuCaixaAtendimento,
        Double potenciaOpticaDbm,
        @Size(max = 120) String equipamentoInstalado,
        @PositiveOrZero Integer dropMetros,
        @PositiveOrZero Integer conectoresUtilizados,
        @NotNull Boolean testeVelocidadeOk
    ) {
    }

    public record DadosVistoria(
        ViabilidadeTecnica viabilidadeTecnica,
        @Size(max = 5000) String pendenciasIdentificadas,
        @NotNull Boolean exigeObraCivil
    ) {
    }
}
