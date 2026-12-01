package com.vegh.osmanager.service;

import com.vegh.osmanager.dto.admin.CriarTecnicoRequest;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.OrdemServicoRepository;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUsuarioServiceTest {
    @Mock private UsuarioRepository usuarios;
    @Mock private OrdemServicoRepository ordens;

    @Test
    void createsActiveTechnicianWithEncodedPasswordAndOptionalDetails() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        AdminUsuarioService service = new AdminUsuarioService(usuarios, ordens, encoder);
        when(usuarios.existsByEmailIgnoreCase("tech@example.com")).thenReturn(false);
        when(usuarios.save(any(Usuario.class))).thenAnswer(invocation -> {
            Usuario user = invocation.getArgument(0);
            user.setId(UUID.randomUUID());
            return user;
        });
        when(ordens.countByTecnicoId(any())).thenReturn(0L);

        var response = service.criarTecnico(new CriarTecnicoRequest(
            " Técnico 1 ",
            "Tech@Example.com",
            "senha-segura-123",
            " M-42 ",
            "  ",
            " Norte "
        ));

        assertThat(response.perfil()).isEqualTo(PerfilUsuario.TECNICO);
        assertThat(response.ativo()).isTrue();
        assertThat(response.email()).isEqualTo("tech@example.com");
        assertThat(response.matricula()).isEqualTo("M-42");
        assertThat(response.telefone()).isNull();
        assertThat(response.regiao()).isEqualTo("Norte");
        verify(usuarios).save(org.mockito.ArgumentMatchers.argThat(user ->
            encoder.matches("senha-segura-123", user.getPassword())));
    }
}
