package com.vegh.osmanager.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.vegh.osmanager.model.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {
    private static final String ISSUER = "osmanager";
    private final Algorithm algorithm;
    private final long expirationMs;

    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET deve conter pelo menos 32 bytes.");
        }
        if (expirationMs <= 0) {
            throw new IllegalArgumentException("JWT_EXPIRATION_MS deve ser maior que zero.");
        }
        this.algorithm = Algorithm.HMAC256(secret);
        this.expirationMs = expirationMs;
    }

    public String gerarToken(Usuario usuario) {
        Instant agora = Instant.now();
        return JWT.create()
            .withIssuer(ISSUER)
            .withSubject(usuario.getEmail())
            .withClaim("perfil", usuario.getPerfil().name())
            .withIssuedAt(Date.from(agora))
            .withExpiresAt(Date.from(agora.plusMillis(expirationMs)))
            .sign(algorithm);
    }

    public DecodedJWT validarToken(String token) {
        return JWT.require(algorithm)
            .withIssuer(ISSUER)
            .build()
            .verify(token);
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}
