package tn.tunisiaclaim.vendor.dto;

import tn.tunisiaclaim.vendor.VendorPlateforme;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record VendorResponse(
        UUID id,
        String nom,
        VendorPlateforme plateforme,
        String url,
        String description,
        String ville,
        String photoUrl,
        BigDecimal noteMoyenne,
        int nombreReclamations,
        boolean verifie,
        boolean verificationDemandee,
        UUID ownerId,
        Instant createdAt
) {
}
