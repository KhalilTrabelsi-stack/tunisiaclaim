package tn.tunisiaclaim.vendor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface VendorRepository extends JpaRepository<OnlineVendor, UUID> {

    @Query("""
            select v from OnlineVendor v
            where (:plateforme is null or v.plateforme = :plateforme)
              and (:ville is null or lower(v.ville) = lower(:ville))
              and (:minNote is null or v.noteMoyenne >= :minNote)
              and (:q is null or lower(v.nom) like lower(concat('%', :q, '%'))
                   or lower(v.url) like lower(concat('%', :q, '%'))
                   or lower(v.ville) like lower(concat('%', :q, '%')))
            """)
    Page<OnlineVendor> search(@Param("plateforme") VendorPlateforme plateforme,
                              @Param("ville") String ville,
                              @Param("minNote") Double minNote,
                              @Param("q") String q,
                              Pageable pageable);

    List<OnlineVendor> findByOwnerIdOrderByNomAsc(UUID ownerId);

    long countByVerificationDemandeeTrue();

    /** Vendeurs fiables : meilleure note, puis le moins de réclamations publiées. */
    @Query("select v from OnlineVendor v order by v.noteMoyenne desc, v.nombreReclamations asc")
    List<OnlineVendor> findTopReliable(@org.springframework.data.domain.PageableDefault(size = 10) Pageable pageable);

    /** Pires vendeurs : plus de réclamations publiées, puis plus mauvaise note. */
    @Query("select v from OnlineVendor v order by v.nombreReclamations desc, v.noteMoyenne asc")
    List<OnlineVendor> findTopWorst(@org.springframework.data.domain.PageableDefault(size = 10) Pageable pageable);
}
