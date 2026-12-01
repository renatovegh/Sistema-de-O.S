package com.vegh.osmanager.controller;

import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioRepository usuarios;

    public UsuarioController(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @GetMapping("/tecnicos")
    @PreAuthorize("hasRole('ADMIN')")
    public List<TecnicoResponse> listarTecnicos() {
        return usuarios.findAllByPerfilAndAtivoTrueOrderByNomeAsc(PerfilUsuario.TECNICO).stream()
            .map(usuario -> new TecnicoResponse(usuario.getId(), usuario.getNome(), usuario.getEmail()))
            .toList();
    }

    public record TecnicoResponse(UUID id, String nome, String email) {
    }
}
