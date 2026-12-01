package com.vegh.osmanager.dto.os;

import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record OrdemServicoResponse(
    Long id,
    String protocolo,
    String clienteNome,
    String clienteTelefone,
    String enderecoCompleto,
    String cep,
    TipoServico tipoServico,
    StatusOs status,
    LocalDateTime dataAgendamento,
    LocalDateTime dataConclusao,
    String observacoesGestor,
    String relatorioTecnico,
    String googleEventId,
    UUID tecnicoId,
    String tecnicoNome,
    List<EvidenciaFotoResponse> evidencias
) {
    public static OrdemServicoResponse from(OrdemServico ordem) {
        return new OrdemServicoResponse(
            ordem.getId(),
            ordem.getProtocolo(),
            ordem.getClienteNome(),
            ordem.getClienteTelefone(),
            ordem.getEnderecoCompleto(),
            ordem.getCep(),
            ordem.getTipoServico(),
            ordem.getStatus(),
            ordem.getDataAgendamento(),
            ordem.getDataConclusao(),
            ordem.getObservacoesGestor(),
            ordem.getRelatorioTecnico(),
            ordem.getGoogleEventId(),
            ordem.getTecnico() == null ? null : ordem.getTecnico().getId(),
            ordem.getTecnico() == null ? null : ordem.getTecnico().getNome(),
            ordem.getEvidencias().stream()
                .map(evidencia -> new EvidenciaFotoResponse(
                    evidencia.getId(),
                    evidencia.getUrlArquivo(),
                    evidencia.getEtapa(),
                    evidencia.getDataUpload()
                ))
                .toList()
        );
    }
}
