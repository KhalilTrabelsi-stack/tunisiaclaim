package tn.tunisiaclaim.admin.dto;

import tn.tunisiaclaim.admin.Category;

import java.util.UUID;

public record CategoryResponse(
        UUID id,
        String type,
        String nom,
        String libelle,
        String icone,
        String couleur,
        int ordre
) {
    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(), category.getType().name(), category.getNom(),
                category.getLibelle(), category.getIcone(), category.getCouleur(), category.getOrdre());
    }
}
