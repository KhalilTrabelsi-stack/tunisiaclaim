package tn.tunisiaclaim.restaurant.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Map;

public record CreateRestaurantRequest(
        @NotBlank @Size(max = 150) String nom,
        @NotBlank @Size(max = 60) String ville,
        @Size(max = 250) String adresse,
        @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
        @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
        @Size(max = 30) String telephone,
        @Size(max = 80) String cuisineType,
        String description,
        Map<String, String> horairesJson,
        @Size(max = 500) String photoUrl
) {
}
