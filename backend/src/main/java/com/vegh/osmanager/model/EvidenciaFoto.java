package com.vegh.osmanager.model;

import com.vegh.osmanager.model.enums.EtapaEvidencia;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "evidencias_foto")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EvidenciaFoto {
    @Id
    @UuidGenerator
    private UUID id;

    @Column(nullable = false, length = 1000)
    private String urlArquivo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EtapaEvidencia etapa;

    @Column(nullable = false)
    private LocalDateTime dataUpload;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ordem_servico_id", nullable = false)
    private OrdemServico ordemServico;

    @PrePersist
    void preencherDataUpload() {
        if (dataUpload == null) {
            dataUpload = LocalDateTime.now();
        }
    }

    public EvidenciaFoto(String urlArquivo, EtapaEvidencia etapa, OrdemServico ordemServico) {
        this.urlArquivo = urlArquivo;
        this.etapa = etapa;
        this.ordemServico = ordemServico;
    }
}
