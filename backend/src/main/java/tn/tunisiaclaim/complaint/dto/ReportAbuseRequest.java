package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReportAbuseRequest(
        @NotBlank @Size(max = 500) String raison
) {
}
