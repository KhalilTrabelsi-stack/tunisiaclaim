package tn.tunisiaclaim.complaint;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OfficialResponseRepository extends JpaRepository<OfficialResponse, UUID> {
    List<OfficialResponse> findByComplaintIdOrderByCreatedAtAsc(UUID complaintId);
}
