package tn.tunisiaclaim.dashboard;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record VendorOverviewResponse(
        long totalRecues,
        long enAttente,
        long publiees,
        long resolues,
        long rejetees,
        List<OwnedItem> restaurants,
        List<OwnedItem> vendeurs,
        List<AdminOverviewResponse.TimelinePoint> timeline30j
) {
    public record OwnedItem(UUID id, String nom, String type, BigDecimal noteMoyenne, long nombreReclamations) {
    }
}
