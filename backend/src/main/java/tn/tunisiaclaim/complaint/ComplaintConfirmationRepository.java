package tn.tunisiaclaim.complaint;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ComplaintConfirmationRepository extends JpaRepository<ComplaintConfirmation, UUID> {
    Optional<ComplaintConfirmation> findByComplaintIdAndUserId(UUID complaintId, UUID userId);
    boolean existsByComplaintIdAndUserId(UUID complaintId, UUID userId);
    long countByComplaintId(UUID complaintId);
}
