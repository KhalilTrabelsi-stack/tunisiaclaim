package tn.tunisiaclaim.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {
    Optional<Favorite> findByUserIdAndTypeAndTargetId(UUID userId, Favorite.FavoriteType type, UUID targetId);
    List<Favorite> findByUserIdOrderByCreatedAtDesc(UUID userId);
}
