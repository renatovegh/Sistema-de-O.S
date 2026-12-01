package com.vegh.osmanager.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class TipoServicoLegacyMigration implements CommandLineRunner {
    private static final Logger LOGGER = LoggerFactory.getLogger(TipoServicoLegacyMigration.class);
    private final JdbcTemplate jdbcTemplate;

    public TipoServicoLegacyMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        migrar("INSTALACAO", "INSTALACAO_CLIENTE");
        migrar("VISTORIA_MDU", "VISTORIA");
        migrar("REPARO_EXTERNO", "MANUTENCAO");
    }

    private void migrar(String tipoAntigo, String tipoNovo) {
        int atualizados = jdbcTemplate.update(
            "UPDATE ordens_servico SET tipo_servico = ? WHERE tipo_servico = ?",
            tipoNovo,
            tipoAntigo
        );
        if (atualizados > 0) {
            LOGGER.info("Migrados {} registros de tipo de serviço {} para {}.", atualizados, tipoAntigo, tipoNovo);
        }
    }
}
