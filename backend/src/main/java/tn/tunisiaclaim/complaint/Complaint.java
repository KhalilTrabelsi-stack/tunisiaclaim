package tn.tunisiaclaim.complaint;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.tunisiaclaim.restaurant.Restaurant;
import tn.tunisiaclaim.user.User;
import tn.tunisiaclaim.vendor.OnlineVendor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Réclamation polymorphe : RESTAURANT (restaurant + categorieResto)
 * XOR PRODUIT (vendor + categorieProduit) — garanti par CHECK en BDD (V3).
 */
@Entity
@Table(name = "complaints")
@Getter
@Setter
@NoArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "type", nullable = false, columnDefinition = "complaint_type")
    private ComplaintType type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "restaurant_id")
    private Restaurant restaurant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id")
    private OnlineVendor vendor;

    @Column(nullable = false)
    private int note;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    // --- Module 1 : restaurant ---
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "categorie_resto", columnDefinition = "restaurant_category")
    private RestaurantCategory categorieResto;

    @Column(name = "date_visite")
    private LocalDate dateVisite;

    @Column(name = "montant", precision = 10, scale = 3)
    private BigDecimal montant;

    // --- Module 2 : produit (dépôt Étape 5) ---
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "categorie_produit", columnDefinition = "product_category")
    private ProductCategory categorieProduit;

    @Column(name = "produit_nom", length = 200)
    private String produitNom;

    @Column(name = "prix_paye", precision = 10, scale = 3)
    private BigDecimal prixPaye;

    @Column(name = "date_achat")
    private LocalDate dateAchat;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "mode_paiement", columnDefinition = "payment_method")
    private PaymentMethod modePaiement;

    @Column(name = "vendeur_contacte")
    private Boolean vendeurContacte;

    @Column(name = "reponse_vendeur", columnDefinition = "TEXT")
    private String reponseVendeur;

    // --- Modération / statut ---
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "statut", nullable = false, columnDefinition = "complaint_status")
    private ComplaintStatus statut = ComplaintStatus.EN_ATTENTE;

    @Column(name = "motif_rejet", length = 500)
    private String motifRejet;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
