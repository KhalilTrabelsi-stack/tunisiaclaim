package tn.tunisiaclaim.complaint.dto;

import java.time.Instant;
import java.util.UUID;

public record CommentResponse(
        UUID id,
        UUID userId,
        String auteurPrenom,
        String auteurNom,
        String texte,
        Instant createdAt
) {
}
