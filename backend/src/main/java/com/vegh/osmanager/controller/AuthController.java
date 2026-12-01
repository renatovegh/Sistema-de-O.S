package com.vegh.osmanager.controller;

import com.vegh.osmanager.dto.auth.AuthResponse;
import com.vegh.osmanager.dto.auth.LoginRequest;
import com.vegh.osmanager.dto.auth.RegisterRequest;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.security.JwtService;
import com.vegh.osmanager.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(
        AuthenticationManager authenticationManager,
        AuthService authService,
        JwtService jwtService
    ) {
        this.authenticationManager = authenticationManager;
        this.authService = authService;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        var authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                request.email().trim().toLowerCase(Locale.ROOT),
                request.senha()
            )
        );
        return criarResposta((Usuario) authentication.getPrincipal());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        Usuario usuario = authService.registrarTecnico(request);
        return criarResposta(usuario);
    }

    private AuthResponse criarResposta(Usuario usuario) {
        return new AuthResponse(
            jwtService.gerarToken(usuario),
            "Bearer",
            jwtService.getExpirationMs(),
            usuario.getId(),
            usuario.getNome(),
            usuario.getEmail(),
            usuario.getPerfil(),
            usuario.getGoogleAccessToken() != null || usuario.getGoogleRefreshToken() != null
        );
    }
}
