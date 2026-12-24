package tn.tunisiaclaim.user.dto;

import tn.tunisiaclaim.user.Role;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String nom,
        String prenom,
        String ville,
        Role role,
        String avatarUrl,
        boolean banni,
        Instant createdAt
) {
}
