package com.vegh.osmanager.dto.admin;

import com.vegh.osmanager.model.enums.PerfilUsuario;
import jakarta.validation.constraints.NotNull;

public record AtualizarPerfilUsuarioRequest(@NotNull PerfilUsuario perfil) {
}
