package com.vegh.osmanager.controller;

import com.vegh.osmanager.dto.os.AtualizarStatusOsRequest;
import com.vegh.osmanager.dto.os.AtribuirTecnicoRequest;
import com.vegh.osmanager.dto.os.BaixaOsResponse;
import com.vegh.osmanager.dto.os.CriarOrdemServicoRequest;
import com.vegh.osmanager.dto.os.EvidenciaFotoResponse;
import com.vegh.osmanager.dto.os.EncerrarOrdemServicoRequest;
import com.vegh.osmanager.dto.os.OrdemServicoResponse;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.EtapaEvidencia;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import com.vegh.osmanager.service.OrdemServicoService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/os")
public class OrdemServicoController {
    private final OrdemServicoService ordemServicoService;

    public OrdemServicoController(OrdemServicoService ordemServicoService) {
        this.ordemServicoService = ordemServicoService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public OrdemServicoResponse criar(@Valid @RequestBody CriarOrdemServicoRequest request) {
        return ordemServicoService.criar(request);
    }

    @PatchMapping("/{id}/tecnico")
    @PreAuthorize("hasRole('ADMIN')")
    public OrdemServicoResponse atribuirTecnico(
        @PathVariable Long id,
        @Valid @RequestBody AtribuirTecnicoRequest request
    ) {
        return ordemServicoService.atribuirTecnico(id, request);
    }

    @GetMapping
    public Page<OrdemServicoResponse> listar(
        @AuthenticationPrincipal Usuario usuario,
        @RequestParam(required = false) StatusOs status,
        @RequestParam(required = false) UUID tecnicoId,
        @RequestParam(required = false) TipoServico tipoServico,
        @RequestParam(required = false) LocalDateTime dataInicio,
        @RequestParam(required = false) LocalDateTime dataFim,
        @PageableDefault(size = 20, sort = "dataAgendamento") Pageable pageable
    ) {
        return ordemServicoService.listar(
            usuario, status, tecnicoId, tipoServico, dataInicio, dataFim, pageable);
    }

    @GetMapping("/{id}")
    public OrdemServicoResponse buscar(
        @PathVariable Long id,
        @AuthenticationPrincipal Usuario usuario
    ) {
        return ordemServicoService.buscar(id, usuario);
    }

    @GetMapping("/{id}/baixa")
    @PreAuthorize("hasRole('ADMIN')")
    public BaixaOsResponse buscarBaixa(@PathVariable Long id) {
        return ordemServicoService.buscarBaixa(id);
    }

    @PostMapping("/{id}/evidencias")
    @PreAuthorize("hasAnyRole('TECNICO', 'ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public EvidenciaFotoResponse adicionarEvidencia(
        @PathVariable Long id,
        @RequestParam("file") MultipartFile file,
        @RequestParam("etapa") EtapaEvidencia etapa,
        @AuthenticationPrincipal Usuario usuario
    ) {
        return ordemServicoService.adicionarEvidencia(id, file, etapa, usuario);
    }

    @GetMapping("/{id}/relatorio-pdf")
    public ResponseEntity<byte[]> gerarRelatorioPdf(
        @PathVariable Long id,
        @AuthenticationPrincipal Usuario usuario
    ) {
        byte[] pdf = ordemServicoService.gerarRelatorioPdf(id, usuario);
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"relatorio-OS-" + id + ".pdf\"")
            .body(pdf);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('TECNICO', 'ADMIN')")
    public OrdemServicoResponse atualizarStatus(
        @PathVariable Long id,
        @Valid @RequestBody AtualizarStatusOsRequest request,
        @AuthenticationPrincipal Usuario usuario
    ) {
        return ordemServicoService.atualizarStatus(id, request, usuario);
    }

    @PostMapping("/{id}/encerrar")
    @PreAuthorize("hasAnyRole('TECNICO', 'ADMIN')")
    public OrdemServicoResponse encerrar(
        @PathVariable Long id,
        @Valid @RequestBody EncerrarOrdemServicoRequest request,
        @AuthenticationPrincipal Usuario usuario
    ) {
        return ordemServicoService.encerrar(id, request, usuario);
    }
}
