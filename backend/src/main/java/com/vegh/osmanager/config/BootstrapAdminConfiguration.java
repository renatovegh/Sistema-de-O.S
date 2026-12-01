package com.vegh.osmanager.config;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;

@Configuration
public class BootstrapAdminConfiguration {
    @Bean
    CommandLineRunner bootstrapAdmin(
        UsuarioRepository usuarios,
        PasswordEncoder passwordEncoder,
        @Value("${app.bootstrap-admin.email:}") String email,
        @Value("${app.bootstrap-admin.password:}") String password
    ) {
        return args -> {
            if (StringUtils.hasText(email) != StringUtils.hasText(password)) {
                throw new IllegalStateException(
                    "BOOTSTRAP_ADMIN_EMAIL e BOOTSTRAP_ADMIN_PASSWORD devem ser configurados juntos.");
            }
            if (!StringUtils.hasText(email)) {
                return;
            }

            String normalizedEmail = email.trim().toLowerCase();
            if (usuarios.existsByEmailIgnoreCase(normalizedEmail)) {
                return;
            }
            if (password.length() < 12 || password.length() > 72) {
                throw new IllegalStateException("A senha inicial do administrador deve ter entre 12 e 72 caracteres.");
            }

            usuarios.save(new Usuario(
                "Administrador",
                normalizedEmail,
                passwordEncoder.encode(password),
                PerfilUsuario.ADMIN
            ));
        };
    }
}
