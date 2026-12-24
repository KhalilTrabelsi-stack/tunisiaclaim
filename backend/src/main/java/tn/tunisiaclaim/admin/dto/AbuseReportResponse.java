package tn.tunisiaclaim.admin.dto;

import tn.tunisiaclaim.complaint.AbuseReport;

import java.time.Instant;
import java.util.UUID;

public record AbuseReportResponse(
        UUID id,
        UUID complaintId,
        String raison,
        boolean traite,
        String auteurEmail,
        Instant createdAt
) {
    public static AbuseReportResponse from(AbuseReport report) {
        return new AbuseReportResponse(
                report.getId(),
                report.getComplaint().getId(),
                report.getRaison(),
                report.isTraite(),
                report.getUser().getEmail(),
                report.getCreatedAt());
    }
}
