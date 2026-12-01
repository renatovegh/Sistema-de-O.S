package com.vegh.osmanager.controller;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.service.GoogleCalendarService;
import com.vegh.osmanager.service.GoogleOAuthStateService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@RestController
@RequestMapping("/api/google")
@Validated
public class GoogleAuthController {
    private final GoogleCalendarService googleCalendarService;
    private final GoogleOAuthStateService oauthStateService;

    public GoogleAuthController(
        GoogleCalendarService googleCalendarService,
        GoogleOAuthStateService oauthStateService
    ) {
        this.googleCalendarService = googleCalendarService;
        this.oauthStateService = oauthStateService;
    }

    @GetMapping("/auth-url")
    public AuthUrlResponse authUrl(@AuthenticationPrincipal Usuario usuario) {
        return new AuthUrlResponse(googleCalendarService.gerarUrlAutorizacao(usuario));
    }

    @GetMapping("/callback")
    public CallbackResponse callback(
        @RequestParam(required = false) String code,
        @RequestParam @NotBlank String state,
        @RequestParam(required = false) String error
    ) {
        UUID usuarioId = oauthStateService.consume(state);
        if (StringUtils.hasText(error)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Autorização Google recusada.");
        }
        if (!StringUtils.hasText(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O Google não retornou um código OAuth.");
        }
        googleCalendarService.trocarCodeESalvarTokens(usuarioId, code);
        return new CallbackResponse("Google Agenda conectado com sucesso.");
    }

    public record AuthUrlResponse(String authorizationUrl) {
    }

    public record CallbackResponse(String message) {
    }
}
