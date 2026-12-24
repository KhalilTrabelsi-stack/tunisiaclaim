package tn.tunisiaclaim.notification;

import java.time.Instant;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        NotificationType type,
        String message,
        UUID complaintId,
        boolean lue,
        Instant createdAt
) {
    static NotificationResponse from(Notification n) {
        return new NotificationResponse(
                n.getId(), n.getType(), n.getMessage(),
                n.getComplaint() != null ? n.getComplaint().getId() : null,
                n.isLue(), n.getCreatedAt());
    }
}
