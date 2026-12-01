package com.vegh.osmanager.dto.auth;

import com.vegh.osmanager.model.enums.PerfilUsuario;

import java.util.UUID;

public record AuthResponse(
    String token,
    String tokenType,
    long expiresIn,
    UUID id,
    String nome,
    String email,
    PerfilUsuario perfil,
    boolean googleCalendarConnected
) {
}
