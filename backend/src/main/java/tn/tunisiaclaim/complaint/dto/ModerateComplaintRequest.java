package tn.tunisiaclaim.complaint.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.tunisiaclaim.complaint.ComplaintStatus;

/** Modération admin : PUBLIEE / RESOLUE / REJETEE (+ motif obligatoire si REJETEE, vérifié en service). */
public record ModerateComplaintRequest(
        @NotNull ComplaintStatus statut,
        @Size(max = 500) String motifRejet
) {
}
