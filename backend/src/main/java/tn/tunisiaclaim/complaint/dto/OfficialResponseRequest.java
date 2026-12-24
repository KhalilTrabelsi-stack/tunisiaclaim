package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OfficialResponseRequest(
        @NotBlank @Size(min = 10, max = 3000) String message
) {
}
