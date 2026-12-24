package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.*;
import tn.tunisiaclaim.complaint.RestaurantCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Dépôt réclamation restaurant (Module 1). Photos envoyées en multipart séparé (max 5). */
public record CreateRestaurantComplaintRequest(
        @NotNull UUID restaurantId,
        @NotNull RestaurantCategory categorieResto,
        @NotNull @Min(1) @Max(5) Integer note,
        @NotBlank @Size(min = 20, max = 5000) String description,
        LocalDate dateVisite,
        @DecimalMin("0") BigDecimal montant
) {
}
