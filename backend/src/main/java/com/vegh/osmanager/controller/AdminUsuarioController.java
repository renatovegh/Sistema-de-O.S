package com.vegh.osmanager.controller;

import com.vegh.osmanager.dto.admin.AdminUsuarioResponse;
import com.vegh.osmanager.dto.admin.AtualizarPerfilUsuarioRequest;
import com.vegh.osmanager.dto.admin.AtualizarStatusUsuarioRequest;
import com.vegh.osmanager.dto.admin.CriarTecnicoRequest;
import com.vegh.osmanager.service.AdminUsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/usuarios")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUsuarioController {
    private final AdminUsuarioService adminUsuarioService;

    public AdminUsuarioController(AdminUsuarioService adminUsuarioService) {
        this.adminUsuarioService = adminUsuarioService;
    }

    @PostMapping("/tecnicos")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminUsuarioResponse criarTecnico(@Valid @RequestBody CriarTecnicoRequest request) {
        return adminUsuarioService.criarTecnico(request);
    }

    @GetMapping("/tecnicos")
    public List<AdminUsuarioResponse> listarTecnicos(
        @RequestParam(required = false) String nome,
        @RequestParam(required = false) Boolean ativo
    ) {
        return adminUsuarioService.listarTecnicos(nome, ativo);
    }

    @PatchMapping("/{id}/status")
    public AdminUsuarioResponse atualizarStatus(
        @PathVariable UUID id,
        @Valid @RequestBody AtualizarStatusUsuarioRequest request
    ) {
        return adminUsuarioService.atualizarStatus(id, request);
    }

    @PatchMapping("/{id}/perfil")
    public AdminUsuarioResponse atualizarPerfil(
        @PathVariable UUID id,
        @Valid @RequestBody AtualizarPerfilUsuarioRequest request
    ) {
        return adminUsuarioService.atualizarPerfil(id, request);
    }
}
