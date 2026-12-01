package com.vegh.osmanager.repository;

import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class OrdemServicoSpecification {
    private OrdemServicoSpecification() {
    }

    public static Specification<OrdemServico> comFiltros(
        StatusOs status,
        UUID tecnicoId,
        TipoServico tipoServico,
        LocalDateTime dataInicio,
        LocalDateTime dataFim
    ) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }
            if (tecnicoId != null) {
                predicates.add(criteriaBuilder.equal(root.get("tecnico").get("id"), tecnicoId));
            }
            if (tipoServico != null) {
                predicates.add(criteriaBuilder.equal(root.get("tipoServico"), tipoServico));
            }
            if (dataInicio != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(
                    root.get("dataAgendamento"), dataInicio));
            }
            if (dataFim != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(
                    root.get("dataAgendamento"), dataFim));
            }

            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };
    }
}
