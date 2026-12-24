package tn.tunisiaclaim.complaint;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ComplaintRepository extends JpaRepository<Complaint, UUID> {

    @Query("""
            select c from Complaint c
            where (:type is null or c.type = :type)
              and c.statut in :statuts
              and (:restaurantId is null or c.restaurant.id = :restaurantId)
              and (:vendorId is null or c.vendor.id = :vendorId)
              and (:catResto is null or c.categorieResto = :catResto)
              and (:catProduit is null or c.categorieProduit = :catProduit)
              and (:paiement is null or c.modePaiement = :paiement)
              and (:q is null or lower(c.description) like lower(concat('%', cast(:q as string), '%'))
                   or lower(c.produitNom) like lower(concat('%', cast(:q as string), '%')))
            """)
    Page<Complaint> searchPublic(@Param("type") ComplaintType type,
                                 @Param("statuts") List<ComplaintStatus> statuts,
                                 @Param("restaurantId") UUID restaurantId,
                                 @Param("vendorId") UUID vendorId,
                                 @Param("catResto") RestaurantCategory catResto,
                                 @Param("catProduit") ProductCategory catProduit,
                                 @Param("paiement") PaymentMethod paiement,
                                 @Param("q") String q,
                                 Pageable pageable);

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
