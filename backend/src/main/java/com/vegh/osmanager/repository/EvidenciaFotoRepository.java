package com.vegh.osmanager.repository;

import com.vegh.osmanager.model.EvidenciaFoto;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface EvidenciaFotoRepository extends JpaRepository<EvidenciaFoto, UUID> {
    long countByOrdemServicoId(Long ordemServicoId);

    @EntityGraph(attributePaths = {"ordemServico", "ordemServico.tecnico"})
    Optional<EvidenciaFoto> findByUrlArquivo(String urlArquivo);
}
