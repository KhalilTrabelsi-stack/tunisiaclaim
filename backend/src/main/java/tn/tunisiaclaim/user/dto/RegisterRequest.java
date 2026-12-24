package tn.tunisiaclaim.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import tn.tunisiaclaim.user.Role;

public record RegisterRequest(
        @NotBlank @Email @Size(max = 180) String email,
        @NotBlank @Size(min = 8, max = 100) String password,
        @NotBlank @Size(max = 80) String nom,
        @NotBlank @Size(max = 80) String prenom,
        @Size(max = 60) String ville,
        /** CLIENT (défaut) ou VENDEUR. ADMIN jamais auto-attribué. */
        Role role
) {
}
