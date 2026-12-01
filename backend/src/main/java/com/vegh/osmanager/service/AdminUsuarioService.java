package com.vegh.osmanager.service;

import com.vegh.osmanager.dto.admin.AdminUsuarioResponse;
import com.vegh.osmanager.dto.admin.AtualizarPerfilUsuarioRequest;
import com.vegh.osmanager.dto.admin.AtualizarStatusUsuarioRequest;
import com.vegh.osmanager.dto.admin.CriarTecnicoRequest;
import com.vegh.osmanager.exception.EmailJaCadastradoException;
import com.vegh.osmanager.exception.RecursoNaoEncontradoException;
import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import com.vegh.osmanager.repository.OrdemServicoRepository;
import com.vegh.osmanager.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AdminUsuarioService {
    private final UsuarioRepository usuarios;
    private final OrdemServicoRepository ordens;
    private final PasswordEncoder passwordEncoder;

    public AdminUsuarioService(
        UsuarioRepository usuarios,
        OrdemServicoRepository ordens,
        PasswordEncoder passwordEncoder
    ) {
        this.usuarios = usuarios;
        this.ordens = ordens;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AdminUsuarioResponse criarTecnico(CriarTecnicoRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new EmailJaCadastradoException();
        }

        Usuario tecnico = new Usuario(
            request.nome().trim(),
            email,
            passwordEncoder.encode(request.senha()),
            PerfilUsuario.TECNICO
        );
        tecnico.setMatricula(blankToNull(request.matricula()));
        tecnico.setTelefone(blankToNull(request.telefone()));
        tecnico.setRegiao(blankToNull(request.regiao()));
        return response(usuarios.save(tecnico));
    }

    @Transactional(readOnly = true)
    public List<AdminUsuarioResponse> listarTecnicos(String nome, Boolean ativo) {
        String nomeFiltro = StringUtils.hasText(nome) ? nome.trim().toLowerCase(Locale.ROOT) : null;
        return usuarios.findAllByPerfilOrderByNomeAsc(PerfilUsuario.TECNICO).stream()
            .filter(usuario -> nomeFiltro == null
                || usuario.getNome().toLowerCase(Locale.ROOT).contains(nomeFiltro))
            .filter(usuario -> ativo == null || usuario.isAtivo() == ativo)
            .map(this::response)
            .toList();
    }

    @Transactional
    public AdminUsuarioResponse atualizarStatus(UUID id, AtualizarStatusUsuarioRequest request) {
        Usuario usuario = buscarUsuario(id);
        usuario.setAtivo(request.ativo());
        return response(usuarios.save(usuario));
    }

    @Transactional
    public AdminUsuarioResponse atualizarPerfil(UUID id, AtualizarPerfilUsuarioRequest request) {
        Usuario usuario = buscarUsuario(id);
        usuario.setPerfil(request.perfil());
        return response(usuarios.save(usuario));
    }

    private AdminUsuarioResponse response(Usuario usuario) {
        return AdminUsuarioResponse.from(usuario, ordens.countByTecnicoId(usuario.getId()));
    }

    private Usuario buscarUsuario(UUID id) {
        return usuarios.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Usuário"));
    }

    private String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
