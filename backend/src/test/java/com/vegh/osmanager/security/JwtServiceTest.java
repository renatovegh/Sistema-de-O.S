package com.vegh.osmanager.security;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class JwtServiceTest {
    private static final String SECRET = "a-test-secret-with-at-least-32-bytes-long";

    @Test
    void generatesVerifiableTokenWithEmailAndRole() {
        JwtService jwtService = new JwtService(SECRET, 60_000);
        Usuario usuario = new Usuario("Técnico", "tecnico@example.com", "encoded", PerfilUsuario.TECNICO);

        var decoded = jwtService.validarToken(jwtService.gerarToken(usuario));

        assertThat(decoded.getSubject()).isEqualTo("tecnico@example.com");
        assertThat(decoded.getClaim("perfil").asString()).isEqualTo("TECNICO");
        assertThat(jwtService.getExpirationMs()).isEqualTo(60_000);
    }

    @Test
    void rejectsJwtSecretsShorterThan256Bits() {
        assertThatIllegalArgumentException()
            .isThrownBy(() -> new JwtService("short-secret", 60_000))
            .withMessageContaining("32 bytes");
    }
}
