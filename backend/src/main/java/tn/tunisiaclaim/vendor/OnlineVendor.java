package tn.tunisiaclaim.vendor;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.tunisiaclaim.user.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Entité vendeur en ligne — fiche complète et endpoints au Module 2 (Étape 5).
 * Présente dès maintenant car référencée par les réclamations (FK).
 */
@Entity
@Table(name = "online_vendors")
@Getter
@Setter
@NoArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class OnlineVendor {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 150)
    private String nom;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "plateforme", nullable = false, columnDefinition = "vendor_plateforme")
    private VendorPlateforme plateforme;

    @Column(length = 500)
    private String url;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 60)
    private String ville;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "note_moyenne", nullable = false, precision = 3, scale = 2)
    private BigDecimal noteMoyenne = BigDecimal.ZERO;

    @Column(name = "nombre_reclamations", nullable = false)
    private int nombreReclamations = 0;

    @Column(nullable = false)
    private boolean verifie = false;

    @Column(name = "verification_demandee", nullable = false)
    private boolean verificationDemandee = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
