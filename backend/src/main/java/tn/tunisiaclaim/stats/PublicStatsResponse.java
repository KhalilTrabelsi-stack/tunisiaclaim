package tn.tunisiaclaim.stats;

public record PublicStatsResponse(
        long totalUtilisateurs,
        long totalRestaurants,
        long totalVendeurs,
        long reclamationsPubliees,
        long reclamationsEnAttente,
        long reclamationsResolues,
        long reclamationsRejetees
) {
}
