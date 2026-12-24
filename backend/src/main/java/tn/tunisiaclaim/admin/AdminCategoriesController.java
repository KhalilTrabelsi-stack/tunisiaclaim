package tn.tunisiaclaim.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.admin.dto.CategoryResponse;
import tn.tunisiaclaim.admin.dto.UpdateCategoryRequest;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/categories")
@Tag(name = "Admin — catégories")
public class AdminCategoriesController {

    private final CategoryRepository repository;

    public AdminCategoriesController(CategoryRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<CategoryResponse> list() {
        return repository.findAllByOrderByTypeAscOrdreAsc().stream().map(CategoryResponse::from).toList();
    }

    @PatchMapping("/{id}")
    @Transactional
    @Operation(summary = "Modifier libellé/icône/couleur d'une catégorie")
    public CategoryResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateCategoryRequest req) {
        Category category = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Catégorie", id));
        if (req.libelle() != null) category.setLibelle(req.libelle());
        if (req.icone() != null) category.setIcone(req.icone());
        if (req.couleur() != null) category.setCouleur(req.couleur());
        return CategoryResponse.from(repository.save(category));
    }
}
