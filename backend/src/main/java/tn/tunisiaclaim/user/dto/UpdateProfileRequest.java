package tn.tunisiaclaim.user.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 80) String nom,
        @Size(max = 80) String prenom,
        @Size(max = 60) String ville,
        @Size(max = 500) String avatarUrl
) {
}
