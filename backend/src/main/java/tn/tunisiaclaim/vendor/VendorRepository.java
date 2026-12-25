package tn.tunisiaclaim.vendor;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

public interface VendorRepository extends JpaRepository<OnlineVendor, UUID>, JpaSpecificationExecutor<OnlineVendor> {

    /**
     * Recherche par prédicats conditionnels (aucun paramètre null typé envoyé à PostgreSQL :
     * les enums/UUID null dans du JPQL inline causaient "could not determine data type of parameter").
     */
    default Page<OnlineVendor> search(VendorPlateforme plateforme, String ville, Double minNote, String q, Pageable pageable) {
        Specification<OnlineVendor> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (plateforme != null) {
                predicates.add(cb.equal(root.get("plateforme"), plateforme));
            }
            if (ville != null && !ville.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("ville")), ville.trim().toLowerCase(Locale.ROOT)));
            }
            if (minNote != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("noteMoyenne"), minNote));
            }
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("nom")), like),
                        cb.like(cb.lower(root.get("url")), like),
                        cb.like(cb.lower(root.get("ville")), like)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    List<OnlineVendor> findByOwnerIdOrderByNomAsc(UUID ownerId);

    Optional<OnlineVendor> findFirstByNomIgnoreCaseAndPlateforme(String nom, VendorPlateforme plateforme);

    long countByVerificationDemandeeTrue();

    /** Vendeurs fiables : meilleure note, puis le moins de réclamations publiées. */
    @Query("select v from OnlineVendor v order by v.noteMoyenne desc, v.nombreReclamations asc")
    List<OnlineVendor> findTopReliable(Pageable pageable);

    /** Pires vendeurs : plus de réclamations publiées, puis plus mauvaise note. */
    @Query("select v from OnlineVendor v order by v.nombreReclamations desc, v.noteMoyenne asc")
    List<OnlineVendor> findTopWorst(Pageable pageable);
}
