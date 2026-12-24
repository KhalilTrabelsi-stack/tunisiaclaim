package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.*;
import tn.tunisiaclaim.complaint.RestaurantCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Dépôt réclamation restaurant (Module 1). Photos envoyées en multipart séparé (max 5).
 * Deux cas : `restaurantId` (fiche existante) OU nouveau restaurant saisi par l'utilisateur
 * (`nouveauRestaurantNom` + `nouveauRestaurantVille` requis, vérifiés en service).
 */
public record CreateRestaurantComplaintRequest(
        UUID restaurantId,
        @Size(max = 150) String nouveauRestaurantNom,
        @Size(max = 60) String nouveauRestaurantVille,
        @Size(max = 250) String nouveauRestaurantAdresse,
        @Size(max = 30) String nouveauRestaurantTelephone,
        @NotNull RestaurantCategory categorieResto,
        @NotNull @Min(1) @Max(5) Integer note,
        @NotBlank @Size(min = 20, max = 5000) String description,
        LocalDate dateVisite,
        @DecimalMin("0") BigDecimal montant
) {
}
