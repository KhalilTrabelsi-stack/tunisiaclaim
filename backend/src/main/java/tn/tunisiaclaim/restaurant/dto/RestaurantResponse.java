package tn.tunisiaclaim.restaurant.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record RestaurantResponse(
        UUID id,
        String nom,
        String ville,
        String adresse,
        BigDecimal latitude,
        BigDecimal longitude,
        String telephone,
        String cuisineType,
        String description,
        Map<String, String> horairesJson,
        String photoUrl,
        BigDecimal noteMoyenne,
        int nombreReclamations,
        UUID ownerId,
        Instant createdAt
) {
}
