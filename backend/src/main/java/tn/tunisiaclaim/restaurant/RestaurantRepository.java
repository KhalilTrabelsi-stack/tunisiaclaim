package tn.tunisiaclaim.restaurant;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RestaurantRepository extends JpaRepository<Restaurant, UUID> {

    @Query("""
            select r from Restaurant r
            where (:ville is null or lower(r.ville) = lower(cast(:ville as string)))
              and (:cuisine is null or lower(r.cuisineType) = lower(cast(:cuisine as string)))
              and (:minNote is null or r.noteMoyenne >= :minNote)
              and (:q is null or lower(r.nom) like lower(concat('%', cast(:q as string), '%'))
                   or lower(r.ville) like lower(concat('%', cast(:q as string), '%'))
                   or lower(r.cuisineType) like lower(concat('%', cast(:q as string), '%')))
            """)
    Page<Restaurant> search(@Param("ville") String ville,
                            @Param("cuisine") String cuisine,
                            @Param("minNote") Double minNote,
                            @Param("q") String q,
                            Pageable pageable);

    @Query("select r from Restaurant r order by r.noteMoyenne desc, r.nombreReclamations desc")
    List<Restaurant> findTopBest(Pageable pageable);

    @Query("select r from Restaurant r order by r.nombreReclamations desc, r.noteMoyenne asc")
    List<Restaurant> findTopWorst(Pageable pageable);

    boolean existsByOwnerId(UUID ownerId);

    List<Restaurant> findByOwnerIdOrderByNomAsc(UUID ownerId);

    Optional<Restaurant> findFirstByNomIgnoreCaseAndVilleIgnoreCase(String nom, String ville);
}
