package com.vegh.osmanager.dto.os;

import com.vegh.osmanager.model.enums.EtapaEvidencia;

import java.time.LocalDateTime;
import java.util.UUID;

public record EvidenciaFotoResponse(
    UUID id,
    String urlArquivo,
    EtapaEvidencia etapa,
    LocalDateTime dataUpload
) {
}
