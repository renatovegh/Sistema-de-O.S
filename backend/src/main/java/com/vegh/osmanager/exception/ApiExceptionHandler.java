package com.vegh.osmanager.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException exception) {
        Map<String, String> errors = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors()
            .forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return response(HttpStatus.BAD_REQUEST, "Dados inválidos.", Map.of("campos", errors));
    }

    @ExceptionHandler(EmailJaCadastradoException.class)
    ResponseEntity<Map<String, Object>> handleDuplicateEmail(EmailJaCadastradoException exception) {
        return response(HttpStatus.CONFLICT, exception.getMessage(), Map.of());
    }

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    ResponseEntity<Map<String, Object>> handleNotFound(RecursoNaoEncontradoException exception) {
        return response(HttpStatus.NOT_FOUND, exception.getMessage(), Map.of());
    }

    @ExceptionHandler({BadCredentialsException.class})
    ResponseEntity<Map<String, Object>> handleBadCredentials() {
        return response(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.", Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<Map<String, Object>> handleConflict() {
        return response(HttpStatus.CONFLICT, "O registro conflita com dados existentes.", Map.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<Map<String, Object>> handleTypeMismatch() {
        return response(HttpStatus.BAD_REQUEST, "Parâmetro inválido.", Map.of());
    }

    @ExceptionHandler(IntegracaoGoogleException.class)
    ResponseEntity<Map<String, Object>> handleGoogleIntegration(IntegracaoGoogleException exception) {
        return response(HttpStatus.BAD_GATEWAY, exception.getMessage(), Map.of());
    }

    @ExceptionHandler(PdfReportException.class)
    ResponseEntity<Map<String, Object>> handlePdfReport(PdfReportException exception) {
        return response(HttpStatus.INTERNAL_SERVER_ERROR, exception.getMessage(), Map.of());
    }

    private ResponseEntity<Map<String, Object>> response(
        HttpStatus status,
        String message,
        Map<String, ?> details
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", message);
        body.putAll(details);
        return ResponseEntity.status(status).body(body);
    }
}
