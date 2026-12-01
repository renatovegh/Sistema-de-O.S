package com.vegh.osmanager.dto.os;

import com.vegh.osmanager.model.enums.TipoServico;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.UUID;

public record CriarOrdemServicoRequest(
    @NotBlank @Size(max = 120) String clienteNome,
    @NotBlank @Pattern(regexp = "^[0-9+() .-]{8,30}$") String clienteTelefone,
    @NotBlank @Size(max = 500) String enderecoCompleto,
    @NotBlank @Pattern(regexp = "^[0-9]{5}-?[0-9]{3}$") String cep,
    @NotNull TipoServico tipoServico,
    LocalDateTime dataAgendamento,
    @Size(max = 5000) String observacoesGestor,
    UUID tecnicoId
) {
}
