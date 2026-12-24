package tn.tunisiaclaim.complaint;

/** Mappe l'enum PostgreSQL `product_category` (V3) — dépôt produit : Étape 5. */
public enum ProductCategory {
    PRODUIT_NON_RECU, PRODUIT_DIFFERENT, PRODUIT_DEFECTUEUX, RETARD_LIVRAISON,
    ARNAQUE, FAUSSE_PUBLICITE, SERVICE_CLIENT_INEXISTANT, REFUS_REMBOURSEMENT,
    PRODUIT_CONTREFAIT, AUTRE
}
