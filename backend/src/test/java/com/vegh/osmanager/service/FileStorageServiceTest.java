package com.vegh.osmanager.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FileStorageServiceTest {
    private static final byte[] PNG_HEADER = {
        (byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
    };

    @TempDir
    Path temporaryDirectory;

    private FileStorageService fileStorageService;

    @BeforeEach
    void setUp() {
        fileStorageService = new FileStorageService(temporaryDirectory.toString());
    }

    @Test
    void storesImagesWithAllowedExtensionAndMatchingSignature() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
            "file", "evidencia.png", "image/png", PNG_HEADER);

        String publicUrl = fileStorageService.store(file);

        assertTrue(publicUrl.matches("/uploads/[0-9a-f-]{36}\\.png"));
        assertTrue(Files.isRegularFile(fileStorageService.resolveStoredFile(publicUrl)));
        assertEquals(temporaryDirectory.toAbsolutePath().normalize().toUri().toString(),
            fileStorageService.getResourceLocation());
    }

    @Test
    void rejectsUnsupportedExtensionsAndMismatchedImageSignatures() {
        MockMultipartFile unsupported = new MockMultipartFile(
            "file", "script.svg", "image/svg+xml", "<svg/>".getBytes());
        MockMultipartFile mismatched = new MockMultipartFile(
            "file", "photo.jpg", "image/jpeg", PNG_HEADER);

        assertThrows(ResponseStatusException.class, () -> fileStorageService.store(unsupported));
        assertThrows(ResponseStatusException.class, () -> fileStorageService.store(mismatched));
    }

    @Test
    void rejectsPathsOutsideTheEvidenceDirectory() {
        assertThrows(IOException.class, () -> fileStorageService.resolveStoredFile("/uploads/../secret.png"));
        assertThrows(IOException.class, () -> fileStorageService.resolveStoredFile("https://example.test/photo.png"));
    }
}
