package com.vegh.osmanager.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
import com.google.api.client.googleapis.auth.oauth2.GoogleTokenResponse;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.calendar.model.Event;
import com.google.api.services.calendar.model.EventDateTime;
import com.google.auth.oauth2.AccessToken;
import com.google.auth.oauth2.UserCredentials;
import com.google.auth.http.HttpCredentialsAdapter;
import com.vegh.osmanager.exception.IntegracaoGoogleException;
import com.vegh.osmanager.model.OrdemServico;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class GoogleCalendarService {
    private static final String CALENDAR_EVENTS_SCOPE =
        "https://www.googleapis.com/auth/calendar.events";
    private static final ZoneId CALENDAR_ZONE = ZoneId.of("America/Sao_Paulo");

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final UsuarioRepository usuarios;
    private final GoogleOAuthStateService oauthStateService;

    public GoogleCalendarService(
        @Value("${app.google.client-id:}") String clientId,
        @Value("${app.google.client-secret:}") String clientSecret,
        @Value("${app.google.redirect-uri:}") String redirectUri,
        UsuarioRepository usuarios,
        GoogleOAuthStateService oauthStateService
    ) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.usuarios = usuarios;
        this.oauthStateService = oauthStateService;
    }

    public String gerarUrlAutorizacao(Usuario usuario) {
        validarConfiguracaoOAuth();
        try {
            String state = oauthStateService.create(usuario.getId());
            return criarFlow().newAuthorizationUrl()
                .setRedirectUri(redirectUri)
                .setState(state)
                .set("prompt", "consent")
                .build();
        } catch (IOException | GeneralSecurityException exception) {
            throw new IntegracaoGoogleException("Não foi possível iniciar a autorização do Google.", exception);
        }
    }

    @Transactional
    public void trocarCodeESalvarTokens(UUID usuarioId, String code) {
        validarConfiguracaoOAuth();
        Usuario usuario = usuarios.findById(usuarioId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
        try {
            GoogleTokenResponse token = criarFlow()
                .newTokenRequest(code)
                .setRedirectUri(redirectUri)
                .execute();
            usuario.setGoogleAccessToken(token.getAccessToken());
            if (StringUtils.hasText(token.getRefreshToken())) {
                usuario.setGoogleRefreshToken(token.getRefreshToken());
            }
            long expiresIn = token.getExpiresInSeconds() == null ? 3600 : token.getExpiresInSeconds();
            usuario.setGoogleTokenExpiry(LocalDateTime.now(ZoneOffset.UTC).plusSeconds(expiresIn));
            usuarios.save(usuario);
        } catch (IOException | GeneralSecurityException exception) {
            throw new IntegracaoGoogleException("Não foi possível trocar o código OAuth do Google.", exception);
        }
    }

    @Transactional
    public Optional<String> criarEventoAgenda(OrdemServico os) {
        Usuario tecnico = os.getTecnico();
        if (tecnico == null || (!StringUtils.hasText(tecnico.getGoogleAccessToken())
            && !StringUtils.hasText(tecnico.getGoogleRefreshToken()))) {
            return Optional.empty();
        }
        if (os.getDataAgendamento() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Defina a data de agendamento antes de criar evento no Google Agenda.");
        }

        try {
            UserCredentials credentials = obterCredenciaisValidas(tecnico);
            LocalDateTime inicio = os.getDataAgendamento();
            LocalDateTime fim = inicio.plusHours(2);
            Event event = new Event()
                .setSummary("OS #" + os.getProtocolo() + " - " + os.getTipoServico())
                .setLocation(os.getEnderecoCompleto())
                .setDescription(descricaoInicial(os))
                .setStart(eventDateTime(inicio))
                .setEnd(eventDateTime(fim));

            var created = criarCalendar(credentials).events().insert("primary", event).execute();
            return Optional.ofNullable(created.getId());
        } catch (IOException | GeneralSecurityException exception) {
            throw new IntegracaoGoogleException("Não foi possível criar o evento no Google Agenda.", exception);
        }
    }

    @Transactional
    public void atualizarEventoConcluido(OrdemServico os) {
        if (!StringUtils.hasText(os.getGoogleEventId())) {
            return;
        }
        Usuario tecnico = os.getTecnico();
        if (tecnico == null || (!StringUtils.hasText(tecnico.getGoogleAccessToken())
            && !StringUtils.hasText(tecnico.getGoogleRefreshToken()))) {
            throw new IntegracaoGoogleException(
                "A OS possui evento vinculado, mas o técnico não tem uma conta Google conectada.");
        }

        try {
            UserCredentials credentials = obterCredenciaisValidas(tecnico);
            var calendar = criarCalendar(credentials);
            Event event = calendar.events().get("primary", os.getGoogleEventId()).execute();

            String originalTitle = event.getSummary() == null ? "" : event.getSummary();
            if (!originalTitle.startsWith("[CONCLUÍDA] ")) {
                event.setSummary("[CONCLUÍDA] " + originalTitle);
            }
            String separator = "\n\nRelatório técnico:\n";
            String description = event.getDescription() == null ? "" : event.getDescription();
            int previousReport = description.indexOf(separator);
            if (previousReport >= 0) {
                description = description.substring(0, previousReport);
            }
            event.setDescription(description + separator + os.getRelatorioTecnico().trim());
            event.setColorId("10");
            calendar.events().update("primary", event.getId(), event).execute();
        } catch (IOException | GeneralSecurityException exception) {
            throw new IntegracaoGoogleException(
                "Não foi possível atualizar o evento concluído no Google Agenda.", exception);
        }
    }

    private UserCredentials obterCredenciaisValidas(Usuario usuario) throws IOException {
        if (!StringUtils.hasText(usuario.getGoogleAccessToken())
            && !StringUtils.hasText(usuario.getGoogleRefreshToken())) {
            throw new IOException("O técnico não possui um token Google válido.");
        }
        UserCredentials.Builder credentialsBuilder = UserCredentials.newBuilder()
            .setClientId(clientId)
            .setClientSecret(clientSecret)
            .setRefreshToken(usuario.getGoogleRefreshToken());
        if (StringUtils.hasText(usuario.getGoogleAccessToken())) {
            Date expiry = usuario.getGoogleTokenExpiry() == null
                ? new Date(0)
                : Date.from(usuario.getGoogleTokenExpiry().toInstant(ZoneOffset.UTC));
            credentialsBuilder.setAccessToken(new AccessToken(usuario.getGoogleAccessToken(), expiry));
        }
        UserCredentials credentials = credentialsBuilder.build();

        credentials.refreshIfExpired();
        AccessToken accessToken = credentials.getAccessToken();
        if (accessToken != null) {
            usuario.setGoogleAccessToken(accessToken.getTokenValue());
            if (accessToken.getExpirationTime() != null) {
                usuario.setGoogleTokenExpiry(
                    LocalDateTime.ofInstant(accessToken.getExpirationTime().toInstant(), ZoneOffset.UTC));
            }
            usuarios.save(usuario);
        }
        return credentials;
    }

    private GoogleAuthorizationCodeFlow criarFlow() throws IOException, GeneralSecurityException {
        return new GoogleAuthorizationCodeFlow.Builder(
            GoogleNetHttpTransport.newTrustedTransport(),
            GsonFactory.getDefaultInstance(),
            clientId,
            clientSecret,
            List.of(CALENDAR_EVENTS_SCOPE)
        )
            .setAccessType("offline")
            .build();
    }

    private com.google.api.services.calendar.Calendar criarCalendar(UserCredentials credentials)
        throws IOException, GeneralSecurityException {
        return new com.google.api.services.calendar.Calendar.Builder(
            GoogleNetHttpTransport.newTrustedTransport(),
            GsonFactory.getDefaultInstance(),
            new HttpCredentialsAdapter(credentials)
        )
            .setApplicationName("OS Manager")
            .build();
    }

    private EventDateTime eventDateTime(LocalDateTime dateTime) {
        String offsetDateTime = dateTime.atZone(CALENDAR_ZONE).toOffsetDateTime().toString();
        return new EventDateTime().setDateTime(new com.google.api.client.util.DateTime(offsetDateTime));
    }

    private String descricaoInicial(OrdemServico os) {
        return "Cliente: " + os.getClienteNome()
            + "\nTelefone: " + os.getClienteTelefone()
            + "\nTipo de serviço: " + os.getTipoServico()
            + "\nObservações do gestor: "
            + (StringUtils.hasText(os.getObservacoesGestor()) ? os.getObservacoesGestor() : "Nenhuma");
    }

    private void validarConfiguracaoOAuth() {
        if (!StringUtils.hasText(clientId) || !StringUtils.hasText(clientSecret)
            || !StringUtils.hasText(redirectUri)) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE, "As credenciais OAuth do Google não estão configuradas.");
        }
    }
}
