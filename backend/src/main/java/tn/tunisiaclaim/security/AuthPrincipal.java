package tn.tunisiaclaim.security;

import tn.tunisiaclaim.user.Role;

import java.util.UUID;

/** Principal léger porté par le SecurityContext (pas l'entité JPA, pour éviter les requêtes à chaque accès). */
public record AuthPrincipal(UUID userId, String email, Role role) {
}
