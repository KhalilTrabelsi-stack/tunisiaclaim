package tn.tunisiaclaim.complaint.dto;

import java.time.Instant;
import java.util.UUID;

public record OfficialResponseView(
        UUID id,
        String message,
        Instant createdAt
) {
}
