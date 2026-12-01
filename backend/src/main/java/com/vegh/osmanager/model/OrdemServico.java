package com.vegh.osmanager.model;

import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "ordens_servico")
@Getter
@Setter
@NoArgsConstructor
public class OrdemServico {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String protocolo;

    @Column(nullable = false, length = 120)
    private String clienteNome;

    @Column(nullable = false, length = 30)
    private String clienteTelefone;

    @Column(nullable = false, length = 500)
    private String enderecoCompleto;

    @Column(nullable = false, length = 9)
    private String cep;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoServico tipoServico;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusOs status = StatusOs.ABERTA;

    private LocalDateTime dataAgendamento;
    private LocalDateTime dataConclusao;

    @Column(columnDefinition = "TEXT")
    private String observacoesGestor;

    @Column(columnDefinition = "TEXT")
    private String relatorioTecnico;

    @Column(columnDefinition = "TEXT")
    private String dadosBaixaJson;

    @Column(length = 255)
    private String googleEventId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tecnico_id")
    private Usuario tecnico;

    @OneToMany(mappedBy = "ordemServico", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<EvidenciaFoto> evidencias = new ArrayList<>();

    @PrePersist
    void gerarProtocoloSeAusente() {
        if (protocolo == null || protocolo.isBlank()) {
            protocolo = "OS-" + UUID.randomUUID().toString().toUpperCase();
        }
        if (status == null) {
            status = StatusOs.ABERTA;
        }
    }
}
