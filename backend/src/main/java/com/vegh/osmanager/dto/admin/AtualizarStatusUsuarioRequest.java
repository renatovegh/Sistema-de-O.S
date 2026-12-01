package com.vegh.osmanager.dto.admin;

import jakarta.validation.constraints.NotNull;

public record AtualizarStatusUsuarioRequest(@NotNull Boolean ativo) {
}
