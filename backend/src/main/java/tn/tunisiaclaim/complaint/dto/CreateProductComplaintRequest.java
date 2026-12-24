package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.*;
import tn.tunisiaclaim.complaint.PaymentMethod;
import tn.tunisiaclaim.complaint.ProductCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Dépôt réclamation produit acheté en ligne (Module 2). Photos en multipart séparé (max 5). */
public record CreateProductComplaintRequest(
        @NotNull UUID vendorId,
        @NotNull ProductCategory categorieProduit,
        @NotNull @Min(1) @Max(5) Integer note,
        @NotBlank @Size(min = 20, max = 5000) String description,
        @NotBlank @Size(max = 200) String produitNom,
        @DecimalMin("0") BigDecimal prixPaye,
        LocalDate dateAchat,
        @NotNull PaymentMethod modePaiement,
        @NotNull Boolean vendeurContacte,
        /** Obligatoire si vendeurContacte = true (vérifié en service). */
        @Size(max = 3000) String reponseVendeur
) {
}
