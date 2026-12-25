package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.*;
import tn.tunisiaclaim.complaint.PaymentMethod;
import tn.tunisiaclaim.complaint.ProductCategory;
import tn.tunisiaclaim.vendor.VendorPlateforme;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Dépôt réclamation produit acheté en ligne (Module 2). Photos en multipart séparé (max 5).
 * Deux cas : `vendorId` (fiche existante) OU nouveau vendeur saisi par l'utilisateur
 * (`nouveauVendeurNom` + `nouveauVendeurPlateforme` requis, vérifiés en service).
 */
public record CreateProductComplaintRequest(
        UUID vendorId,
        @Size(max = 150) String nouveauVendeurNom,
        VendorPlateforme nouveauVendeurPlateforme,
        @Size(max = 60) String nouveauVendeurVille,
        @Size(max = 500) String nouveauVendeurUrl,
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
