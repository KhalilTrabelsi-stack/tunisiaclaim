package tn.tunisiaclaim.complaint;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.specification.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public interface ComplaintRepository extends JpaRepository<Complaint, UUID>, JpaSpecificationExecutor<Complaint> {

    /**
     * Recherche publique par prédicats conditionnels (aucun paramètre null typé envoyé à PostgreSQL :
     * les enums/UUID null dans du JPQL inline causaient "could not determine data type of parameter").
     */
    default Page<Complaint> searchPublic(ComplaintType type,
                                         List<ComplaintStatus> statuts,
                                         UUID restaurantId,
                                         UUID vendorId,
                                         RestaurantCategory catResto,
                                         ProductCategory catProduit,
                                         PaymentMethod paiement,
                                         String q,
                                         Pageable pageable) {
        Specification<Complaint> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (statuts != null && !statuts.isEmpty()) {
                predicates.add(root.get("statut").in(statuts));
            }
            if (restaurantId != null) {
                predicates.add(cb.equal(root.get("restaurant").get("id"), restaurantId));
            }
            if (vendorId != null) {
                predicates.add(cb.equal(root.get("vendor").get("id"), vendorId));
            }
            if (catResto != null) {
                predicates.add(cb.equal(root.get("categorieResto"), catResto));
            }
            if (catProduit != null) {
                predicates.add(cb.equal(root.get("categorieProduit"), catProduit));
            }
            if (paiement != null) {
                predicates.add(cb.equal(root.get("modePaiement"), paiement));
            }
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("description")), like),
                        cb.like(cb.lower(root.get("produitNom")), like)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    Page<Complaint> findByStatutOrderByCreatedAtDesc(ComplaintStatus statut, Pageable pageable);

    Page<Complaint> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    List<Complaint> findByRestaurantIdOrderByCreatedAtDesc(UUID restaurantId);

    List<Complaint> findByVendorIdOrderByCreatedAtDesc(UUID vendorId);

    @Query("select avg(c.note) from Complaint c where c.restaurant.id = :id and c.statut in :statuts")
    Double averageNoteForRestaurant(@Param("id") UUID id, @Param("statuts") List<ComplaintStatus> statuts);

    long countByRestaurantIdAndStatutIn(UUID restaurantId, List<ComplaintStatus> statuts);

    @Query("select avg(c.note) from Complaint c where c.vendor.id = :id and c.statut in :statuts")
    Double averageNoteForVendor(@Param("id") UUID id, @Param("statuts") List<ComplaintStatus> statuts);

    long countByVendorIdAndStatutIn(UUID vendorId, List<ComplaintStatus> statuts);

    long countByStatut(ComplaintStatus statut);

    long countByStatutIn(List<ComplaintStatus> statuts);

    @Query("select c.categorieResto, count(c) from Complaint c where c.categorieResto is not null group by c.categorieResto order by count(c) desc")
    List<Object[]> countByCategorieResto();

    @Query("select c.categorieProduit, count(c) from Complaint c where c.categorieProduit is not null group by c.categorieProduit order by count(c) desc")
    List<Object[]> countByCategorieProduit();

    @Query("""
            select function('date_trunc', 'day', c.createdAt) as day, count(c)
            from Complaint c
            where c.createdAt >= :from
            group by day order by day
            """)
    List<Object[]> countTimelineSince(@Param("from") java.time.Instant from);

    /** Réclamations reçues par un vendeur/restaurateur (sur ses propres fiches). */
    @Query("""
            select c from Complaint c
            where c.restaurant.owner.id = :ownerId or c.vendor.owner.id = :ownerId
            order by c.createdAt desc
            """)
    Page<Complaint> findReceivedByOwner(@Param("ownerId") java.util.UUID ownerId, Pageable pageable);

    @Query("""
            select function('date_trunc', 'day', c.createdAt) as day, count(c)
            from Complaint c
            where c.createdAt >= :from
              and (c.restaurant.owner.id = :ownerId or c.vendor.owner.id = :ownerId)
            group by day order by day
            """)
    List<Object[]> countReceivedTimelineSince(@Param("ownerId") java.util.UUID ownerId,
                                               @Param("from") java.time.Instant from);

    @Query("""
            select count(c) from Complaint c
            where (c.restaurant.owner.id = :ownerId or c.vendor.owner.id = :ownerId)
              and c.statut = :statut
            """)
    long countReceivedByOwnerAndStatut(@Param("ownerId") java.util.UUID ownerId,
                                       @Param("statut") ComplaintStatus statut);
}
