package com.vegh.osmanager.model;

import com.vegh.osmanager.model.enums.PerfilUsuario;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class UsuarioTest {
    @Test
    void exposesRoleAsSpringSecurityAuthority() {
        Usuario usuario = new Usuario("Admin", "admin@example.com", "encoded", PerfilUsuario.ADMIN);

        assertThat(usuario.getUsername()).isEqualTo("admin@example.com");
        assertThat(usuario.getPassword()).isEqualTo("encoded");
        assertThat(usuario.getAuthorities())
            .extracting("authority")
            .containsExactly("ROLE_ADMIN");
        assertThat(usuario.isEnabled()).isTrue();
    }

    @Test
    void disabledUserIsNotEnabledForAuthentication() {
        Usuario usuario = new Usuario("Técnico", "tech@example.com", "encoded", PerfilUsuario.TECNICO);
        usuario.setAtivo(false);

        assertThat(usuario.isEnabled()).isFalse();
    }
}
