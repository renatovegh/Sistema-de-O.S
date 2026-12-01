package com.vegh.osmanager.repository;

import com.vegh.osmanager.model.Usuario;
import com.vegh.osmanager.model.enums.PerfilUsuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {
    Optional<Usuario> findByEmail(String email);

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<Usuario> findAllByPerfilOrderByNomeAsc(PerfilUsuario perfil);

    List<Usuario> findAllByPerfilAndAtivoTrueOrderByNomeAsc(PerfilUsuario perfil);
}
