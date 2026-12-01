package com.vegh.osmanager.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
    private final Path evidenceDirectory;

    public FileStorageService(@Value("${app.file-storage.evidence-dir:./uploads/evidencias}") String directory) {
        this.evidenceDirectory = Path.of(directory).toAbsolutePath().normalize();
        try {
            Files.createDirectories(evidenceDirectory);
        } catch (IOException exception) {
            throw new IllegalStateException("Não foi possível preparar o diretório de evidências.", exception);
        }
    }

    public String store(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem não vazia.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A imagem não pode exceder 10 MB.");
        }

        String extension = extensionOf(file.getOriginalFilename());
        byte[] content = file.getBytes();
        if (!matchesImageSignature(extension, content)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "O conteúdo do arquivo não corresponde a JPG, PNG ou WEBP.");
        }

        String storedName = UUID.randomUUID() + extension;
        Path destination = evidenceDirectory.resolve(storedName).normalize();
        if (!destination.startsWith(evidenceDirectory)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nome de arquivo inválido.");
        }
        boolean created = false;
        try {
            Files.createFile(destination);
            created = true;
            Files.write(destination, content, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE);
        } catch (IOException exception) {
            if (created) {
                try {
                    Files.deleteIfExists(destination);
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }
            throw exception;
        }
        return "/uploads/" + storedName;
    }

    public Path resolveStoredFile(String publicUrl) throws IOException {
        String prefix = "/uploads/";
        if (!StringUtils.hasText(publicUrl) || !publicUrl.startsWith(prefix)) {
            throw new IOException("A URL da evidência não pertence ao armazenamento local.");
        }

        String storedName = publicUrl.substring(prefix.length());
        if (!storedName.matches("[0-9a-fA-F-]{36}\\.(jpg|jpeg|png|webp)")) {
            throw new IOException("Caminho de evidência inválido.");
        }
        Path resolved = evidenceDirectory.resolve(storedName).normalize();
        if (!resolved.startsWith(evidenceDirectory) || !Files.isRegularFile(resolved)) {
            throw new IOException("Arquivo de evidência não encontrado.");
        }
        return resolved;
    }

    public String getResourceLocation() {
        String location = evidenceDirectory.toUri().toString();
        return location.endsWith("/") ? location : location + "/";
    }

    private static String extensionOf(String originalFilename) {
        String filename = originalFilename == null ? "" : originalFilename.replace('\\', '/');
        filename = filename.substring(filename.lastIndexOf('/') + 1);
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A imagem precisa ter extensão JPG, PNG ou WEBP.");
        }
        String extension = filename.substring(dot).toLowerCase(Locale.ROOT);
        if (!extension.equals(".jpg") && !extension.equals(".jpeg")
            && !extension.equals(".png") && !extension.equals(".webp")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Extensão não permitida. Use JPG, PNG ou WEBP.");
        }
        return extension;
    }

    private static boolean matchesImageSignature(String extension, byte[] content) {
        if (extension.equals(".jpg") || extension.equals(".jpeg")) {
            return content.length >= 3 && (content[0] & 0xff) == 0xff
                && (content[1] & 0xff) == 0xd8 && (content[2] & 0xff) == 0xff;
        }
        if (extension.equals(".png")) {
            return content.length >= 8 && (content[0] & 0xff) == 0x89
                && content[1] == 0x50 && content[2] == 0x4e && content[3] == 0x47
                && content[4] == 0x0d && content[5] == 0x0a
                && content[6] == 0x1a && content[7] == 0x0a;
        }
        return content.length >= 12 && content[0] == 0x52 && content[1] == 0x49
            && content[2] == 0x46 && content[3] == 0x46
            && content[8] == 0x57 && content[9] == 0x45
            && content[10] == 0x42 && content[11] == 0x50;
    }
}
