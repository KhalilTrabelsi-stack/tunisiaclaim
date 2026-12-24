package tn.tunisiaclaim.vendor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.tunisiaclaim.vendor.VendorPlateforme;

public record CreateVendorRequest(
        @NotBlank @Size(max = 150) String nom,
        @NotNull VendorPlateforme plateforme,
        @Size(max = 500) String url,
        String description,
        @Size(max = 60) String ville,
        @Size(max = 500) String photoUrl
) {
}
