package com.vegh.osmanager.repository;

import com.vegh.osmanager.model.OrdemServico;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;
import java.util.UUID;

public interface OrdemServicoRepository extends JpaRepository<OrdemServico, Long>,
    JpaSpecificationExecutor<OrdemServico> {
    @Override
    @EntityGraph(attributePaths = {"tecnico", "evidencias"})
    Optional<OrdemServico> findById(Long id);

    @EntityGraph(attributePaths = {"tecnico", "evidencias"})
    Optional<OrdemServico> findByIdAndTecnicoId(Long id, UUID tecnicoId);

    long countByTecnicoId(UUID tecnicoId);
}
