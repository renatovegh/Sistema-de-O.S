package com.vegh.osmanager.dto.os;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AtribuirTecnicoRequest(@NotNull UUID tecnicoId) {
}
