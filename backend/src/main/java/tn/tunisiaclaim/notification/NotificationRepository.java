package tn.tunisiaclaim.notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    Page<Notification> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    long countByUserIdAndLueFalse(UUID userId);

    @Modifying
    @Query("update Notification n set n.lue = true where n.user.id = :userId and n.lue = false")
    void markAllAsRead(@Param("userId") UUID userId);
}
