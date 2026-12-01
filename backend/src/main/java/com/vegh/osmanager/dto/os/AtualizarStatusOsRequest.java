package com.vegh.osmanager.dto.os;

import com.vegh.osmanager.model.enums.StatusOs;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AtualizarStatusOsRequest(
    @NotNull StatusOs status,
    @Size(max = 10000) String relatorioTecnico
) {
}
