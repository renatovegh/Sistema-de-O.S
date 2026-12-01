package com.vegh.osmanager.dto.admin;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;

import java.util.UUID;

public record AdminUsuarioResponse(
    UUID id,
    String nome,
    String email,
    String matricula,
    String telefone,
    String regiao,
    boolean ativo,
    PerfilUsuario perfil,
    boolean googleCalendarConnected,
    long ordensAtribuidas
) {
    public static AdminUsuarioResponse from(Usuario usuario, long ordensAtribuidas) {
        return new AdminUsuarioResponse(
            usuario.getId(),
            usuario.getNome(),
            usuario.getEmail(),
            usuario.getMatricula(),
            usuario.getTelefone(),
            usuario.getRegiao(),
            usuario.isAtivo(),
            usuario.getPerfil(),
            hasToken(usuario.getGoogleAccessToken()) || hasToken(usuario.getGoogleRefreshToken()),
            ordensAtribuidas
        );
    }

    private static boolean hasToken(String token) {
        return token != null && !token.isBlank();
    }
}
