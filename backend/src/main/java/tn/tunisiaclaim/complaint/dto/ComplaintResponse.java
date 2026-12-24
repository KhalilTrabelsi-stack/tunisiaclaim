package tn.tunisiaclaim.complaint.dto;

import tn.tunisiaclaim.complaint.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ComplaintResponse(
        UUID id,
        UUID userId,
        String auteurNom,
        String auteurPrenom,
        ComplaintType type,
        UUID restaurantId,
        String restaurantNom,
        UUID vendorId,
        String vendorNom,
        int note,
        String description,
        RestaurantCategory categorieResto,
        LocalDate dateVisite,
        BigDecimal montant,
        ProductCategory categorieProduit,
        String produitNom,
        BigDecimal prixPaye,
        LocalDate dateAchat,
        PaymentMethod modePaiement,
        Boolean vendeurContacte,
        String reponseVendeur,
        ComplaintStatus statut,
        List<String> photoUrls,
        long nombreConfirmations,
        long nombreCommentaires,
        boolean confirmeParMoi,
        Instant createdAt,
        Instant updatedAt
) {
}
