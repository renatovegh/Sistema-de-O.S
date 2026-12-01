package com.vegh.osmanager.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CriarTecnicoRequest(
    @NotBlank @Size(max = 120) String nome,
    @NotBlank @Email @Size(max = 254) String email,
    @NotBlank @Size(min = 12, max = 72) String senha,
    @Size(max = 40) String matricula,
    @Size(max = 30) String telefone,
    @Size(max = 100) String regiao
) {
}
