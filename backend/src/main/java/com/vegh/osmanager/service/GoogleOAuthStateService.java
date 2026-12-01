package com.vegh.osmanager.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GoogleOAuthStateService {
    private static final long STATE_TTL_SECONDS = 600;
    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentHashMap<String, PendingAuthorization> pending = new ConcurrentHashMap<>();

    public String create(UUID userId) {
        removeExpired();
        byte[] random = new byte[32];
        secureRandom.nextBytes(random);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        pending.put(state, new PendingAuthorization(userId, Instant.now().plusSeconds(STATE_TTL_SECONDS)));
        return state;
    }

    public UUID consume(String state) {
        PendingAuthorization authorization = pending.remove(state);
        if (authorization == null || authorization.expiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "State OAuth inválido, expirado ou já utilizado.");
        }
        return authorization.userId();
    }

    private void removeExpired() {
        Instant now = Instant.now();
        pending.entrySet().removeIf(entry -> entry.getValue().expiresAt().isBefore(now));
    }

    private record PendingAuthorization(UUID userId, Instant expiresAt) {
    }
}
