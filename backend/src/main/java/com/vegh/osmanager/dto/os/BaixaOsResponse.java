package com.vegh.osmanager.dto.os;

public record BaixaOsResponse(
    String relatorioTecnico,
    EncerrarOrdemServicoRequest dadosBaixa
) {
}
