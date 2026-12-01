package com.vegh.osmanager.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.vegh.osmanager.exception.PdfReportException;
import com.vegh.osmanager.model.EvidenciaFoto;
import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.enums.EtapaEvidencia;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Service
public class PdfReportService {
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Font TITLE_FONT = new Font(Font.HELVETICA, 18, Font.BOLD);
    private static final Font SECTION_FONT = new Font(Font.HELVETICA, 12, Font.BOLD);
    private static final Font LABEL_FONT = new Font(Font.HELVETICA, 9, Font.BOLD);
    private static final Font VALUE_FONT = new Font(Font.HELVETICA, 10, Font.NORMAL);
    private static final List<EtapaEvidencia> EVIDENCE_STAGES = List.of(
        EtapaEvidencia.ANTES,
        EtapaEvidencia.DURANTE,
        EtapaEvidencia.DEPOIS,
        EtapaEvidencia.ASSINATURA
    );

    private final FileStorageService fileStorageService;

    public PdfReportService(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    public byte[] gerar(OrdemServico ordem) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);
        try {
            PdfWriter.getInstance(document, output);
            document.open();
            adicionarCabecalho(document, ordem);
            adicionarDadosOrdem(document, ordem);
            adicionarTexto(document, "Observações do gestor", ordem.getObservacoesGestor());
            adicionarTexto(document, "Relatório técnico", ordem.getRelatorioTecnico());
            adicionarEvidencias(document, ordem.getEvidencias());
            document.close();
            return output.toByteArray();
        } catch (DocumentException | IOException exception) {
            throw new PdfReportException("Não foi possível gerar o relatório PDF da ordem de serviço.", exception);
        } finally {
            if (document.isOpen()) {
                document.close();
            }
        }
    }

    private void adicionarCabecalho(Document document, OrdemServico ordem) throws DocumentException {
        Paragraph title = new Paragraph("Relatório técnico de ordem de serviço", TITLE_FONT);
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);
        Paragraph protocol = new Paragraph("Protocolo: " + valor(ordem.getProtocolo()), SECTION_FONT);
        protocol.setAlignment(Element.ALIGN_CENTER);
        protocol.setSpacingAfter(14);
        document.add(protocol);

        PdfPTable summary = new PdfPTable(3);
        summary.setWidthPercentage(100);
        adicionarCampo(summary, "Agendamento", formatarData(ordem.getDataAgendamento()));
        adicionarCampo(summary, "Conclusão", formatarData(ordem.getDataConclusao()));
        adicionarCampo(summary, "Status", valor(ordem.getStatus()));
        document.add(summary);
        document.add(new Paragraph(" "));
    }

    private void adicionarDadosOrdem(Document document, OrdemServico ordem) throws DocumentException {
        document.add(new Paragraph("Dados da ordem e do cliente", SECTION_FONT));
        PdfPTable details = new PdfPTable(2);
        details.setWidths(new float[] {1, 2});
        details.setWidthPercentage(100);
        adicionarCampo(details, "Cliente", valor(ordem.getClienteNome()));
        adicionarCampo(details, "Telefone", valor(ordem.getClienteTelefone()));
        adicionarCampo(details, "Endereço", valor(ordem.getEnderecoCompleto()));
        adicionarCampo(details, "CEP", valor(ordem.getCep()));
        adicionarCampo(details, "Técnico responsável",
            ordem.getTecnico() == null ? "Não atribuído" : valor(ordem.getTecnico().getNome()));
        adicionarCampo(details, "Tipo de serviço", valor(ordem.getTipoServico()));
        document.add(details);
        document.add(new Paragraph(" "));
    }

    private void adicionarTexto(Document document, String title, String text) throws DocumentException {
        document.add(new Paragraph(title, SECTION_FONT));
        Paragraph content = new Paragraph(valor(text), VALUE_FONT);
        content.setSpacingAfter(10);
        document.add(content);
    }

    private void adicionarEvidencias(Document document, List<EvidenciaFoto> evidencias)
        throws DocumentException, IOException {
        if (evidencias == null || evidencias.isEmpty()) {
            return;
        }
        document.add(new Paragraph("Fotos de evidência", SECTION_FONT));
        for (EtapaEvidencia etapa : EVIDENCE_STAGES) {
            List<EvidenciaFoto> fotosDaEtapa = evidencias.stream()
                .filter(evidencia -> evidencia.getEtapa() == etapa)
                .sorted(Comparator.comparing(
                    EvidenciaFoto::getDataUpload, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
            if (fotosDaEtapa.isEmpty()) {
                continue;
            }

            Paragraph heading = new Paragraph(etapa.name(), LABEL_FONT);
            heading.setSpacingBefore(6);
            heading.setSpacingAfter(4);
            document.add(heading);
            PdfPTable grid = new PdfPTable(3);
            grid.setWidthPercentage(100);
            for (EvidenciaFoto evidencia : fotosDaEtapa) {
                grid.addCell(criarCelulaFoto(evidencia));
            }
            int remainingCells = fotosDaEtapa.size() % 3;
            if (remainingCells != 0) {
                for (int index = remainingCells; index < 3; index++) {
                    grid.addCell(new PdfPCell());
                }
            }
            document.add(grid);
        }
    }

    private PdfPCell criarCelulaFoto(EvidenciaFoto evidencia) throws IOException, DocumentException {
        Path imagePath = fileStorageService.resolveStoredFile(evidencia.getUrlArquivo());
        Image image = carregarImagem(imagePath);
        image.scaleToFit(145, 105);
        image.setAlignment(Element.ALIGN_CENTER);

        PdfPCell cell = new PdfPCell();
        cell.setPadding(7);
        cell.setBorderColor(new Color(220, 220, 220));
        cell.addElement(image);
        LocalDateTime uploadedAt = evidencia.getDataUpload();
        String date = uploadedAt == null ? "Data não informada" : DATE_FORMAT.format(uploadedAt);
        Paragraph caption = new Paragraph("Enviada em " + date, LABEL_FONT);
        caption.setAlignment(Element.ALIGN_CENTER);
        cell.addElement(caption);
        return cell;
    }

    private Image carregarImagem(Path imagePath) throws IOException, DocumentException {
        if (!imagePath.getFileName().toString().toLowerCase().endsWith(".webp")) {
            return Image.getInstance(imagePath.toString());
        }
        BufferedImage webpImage = ImageIO.read(imagePath.toFile());
        if (webpImage == null) {
            throw new IOException("Não foi possível decodificar uma evidência WEBP.");
        }
        ByteArrayOutputStream pngOutput = new ByteArrayOutputStream();
        if (!ImageIO.write(webpImage, "png", pngOutput)) {
            throw new IOException("Não foi possível converter a evidência WEBP para PDF.");
        }
        return Image.getInstance(pngOutput.toByteArray());
    }

    private void adicionarCampo(PdfPTable table, String label, String value) {
        PdfPCell cell = new PdfPCell();
        cell.setPadding(7);
        cell.setBorderColor(new Color(220, 220, 220));
        cell.setBackgroundColor(new Color(248, 249, 250));
        cell.addElement(new Paragraph(label, LABEL_FONT));
        cell.addElement(new Paragraph(value, VALUE_FONT));
        table.addCell(cell);
    }

    private static String formatarData(LocalDateTime date) {
        return date == null ? "Não informada" : DATE_FORMAT.format(date);
    }

    private static String valor(Object value) {
        if (value == null) {
            return "Não informado";
        }
        String text = Objects.toString(value).trim();
        return text.isEmpty() ? "Não informado" : text;
    }
}
