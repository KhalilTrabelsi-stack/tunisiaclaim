package tn.tunisiaclaim.dashboard;

import java.util.List;

public record AdminOverviewResponse(
        long totalUtilisateurs,
        long utilisateursClients,
        long utilisateursVendeurs,
        long totalRestaurants,
        long totalVendeurs,
        long reclamationsEnAttente,
        long reclamationsPubliees,
        long reclamationsResolues,
        long reclamationsRejetees,
        long signalementsEnAttente,
        long verificationsEnAttente,
        List<CountItem> parCategorie,
        List<TimelinePoint> timeline30j
) {
    public record CountItem(String label, long valeur) {
    }

    public record TimelinePoint(String jour, long nombre) {
    }
}
