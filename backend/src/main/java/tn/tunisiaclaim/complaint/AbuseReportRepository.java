package tn.tunisiaclaim.complaint;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AbuseReportRepository extends JpaRepository<AbuseReport, UUID> {
    Page<AbuseReport> findByTraiteFalseOrderByCreatedAtDesc(Pageable pageable);

    Page<AbuseReport> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByTraiteFalse();
}
