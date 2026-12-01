package com.vegh.osmanager.config;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.EvidenciaFotoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

@Component
public class EvidenciaAccessInterceptor implements HandlerInterceptor {
    private final EvidenciaFotoRepository evidencias;

    public EvidenciaAccessInterceptor(EvidenciaFotoRepository evidencias) {
        this.evidencias = evidencias;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
        throws IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Usuario usuario)) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return false;
        }

        String publicUrl = request.getRequestURI();
        var evidencia = evidencias.findByUrlArquivo(publicUrl).orElse(null);
        if (evidencia == null) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return false;
        }
        boolean admin = usuario.getPerfil() == PerfilUsuario.ADMIN;
        boolean tecnicoDaOrdem = evidencia.getOrdemServico().getTecnico() != null
            && evidencia.getOrdemServico().getTecnico().getId().equals(usuario.getId());
        if (!admin && !tecnicoDaOrdem) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND);
            return false;
        }
        return true;
    }
}
