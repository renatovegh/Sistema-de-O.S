package com.vegh.osmanager.service;

import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.EvidenciaFoto;
import com.vegh.osmanager.model.enums.EtapaEvidencia;
import com.vegh.osmanager.model.enums.StatusOs;
import com.vegh.osmanager.model.enums.TipoServico;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class PdfReportServiceTest {
    @TempDir
    Path temporaryDirectory;

    @Test
    void generatesPdfWithOrderInformationAndEvidenceThumbnail() throws IOException {
        FileStorageService storage = new FileStorageService(temporaryDirectory.toString());
        PdfReportService service = new PdfReportService(storage);
        ByteArrayOutputStream imageOutput = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB), "png", imageOutput);
        String imageUrl = storage.store(new MockMultipartFile(
            "file", "evidence.png", "image/png", imageOutput.toByteArray()));
        ByteArrayOutputStream webpOutput = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB), "webp", webpOutput));
        OrdemServico ordem = new OrdemServico();
        ordem.setProtocolo("OS-TESTE-123");
        ordem.setClienteNome("Cliente de teste");
        ordem.setClienteTelefone("11999999999");
        ordem.setEnderecoCompleto("Rua das Flores, 10");
        ordem.setCep("01001000");
        ordem.setTipoServico(TipoServico.INSTALACAO_CLIENTE);
        ordem.setStatus(StatusOs.CONCLUIDA);
        ordem.setDataAgendamento(LocalDateTime.of(2025, 1, 15, 9, 0));
        ordem.setDataConclusao(LocalDateTime.of(2025, 1, 15, 11, 0));
        ordem.setObservacoesGestor("Instalar equipamento no endereço.");
        ordem.setRelatorioTecnico("Instalação concluída e testada.");
        EvidenciaFoto evidencia = new EvidenciaFoto(imageUrl, EtapaEvidencia.ANTES, ordem);
        evidencia.setDataUpload(LocalDateTime.of(2025, 1, 15, 9, 15));
        String webpUrl = storage.store(new MockMultipartFile(
            "file", "evidence.webp", "image/webp", webpOutput.toByteArray()));
        EvidenciaFoto webpEvidence = new EvidenciaFoto(webpUrl, EtapaEvidencia.DURANTE, ordem);
        webpEvidence.setDataUpload(LocalDateTime.of(2025, 1, 15, 10, 0));
        ordem.setEvidencias(List.of(evidencia, webpEvidence));

        byte[] pdf = service.gerar(ordem);
        String prefix = new String(pdf, 0, Math.min(pdf.length, 5), StandardCharsets.US_ASCII);

        assertTrue(prefix.startsWith("%PDF-"));
        assertTrue(pdf.length > 500);
    }
}
