package tn.tunisiaclaim.admin.dto;

import jakarta.validation.constraints.Size;

public record UpdateCategoryRequest(
        @Size(max = 120) String libelle,
        @Size(max = 60) String icone,
        @Size(max = 9) String couleur
) {
}
