package com.vegh.osmanager.service;

import com.vegh.osmanager.dto.auth.RegisterRequest;
import com.vegh.osmanager.exception.EmailJaCadastradoException;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Usuario registrarTecnico(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new EmailJaCadastradoException();
        }
        Usuario usuario = new Usuario(
            request.nome().trim(),
            email,
            passwordEncoder.encode(request.senha()),
            PerfilUsuario.TECNICO
        );
        return usuarios.save(usuario);
    }
}
