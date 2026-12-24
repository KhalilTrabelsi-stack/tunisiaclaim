package tn.tunisiaclaim.restaurant;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.restaurant.dto.CreateRestaurantRequest;
import tn.tunisiaclaim.restaurant.dto.RestaurantResponse;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/restaurants")
@Tag(name = "Restaurants", description = "Fiches restaurants publiques + CRUD propriétaire/admin")
public class RestaurantController {

    private final RestaurantService service;

    public RestaurantController(RestaurantService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Liste publique filtrée (ville, cuisine, note min, recherche)")
    public Page<RestaurantResponse> search(
            @RequestParam(required = false) String ville,
            @RequestParam(required = false) String cuisine,
            @RequestParam(required = false) Double minNote,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20) Pageable pageable) {
        return service.search(ville, cuisine, minNote, q, pageable);
    }

    @GetMapping("/top-best")
    public java.util.List<RestaurantResponse> topBest() {
        return service.topBest();
    }

    @GetMapping("/top-worst")
    public java.util.List<RestaurantResponse> topWorst() {
        return service.topWorst();
    }

    @GetMapping("/{id}")
    public RestaurantResponse getById(@PathVariable UUID id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une fiche (VENDEUR propriétaire ou ADMIN)")
    public RestaurantResponse create(@Valid @RequestBody CreateRestaurantRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public RestaurantResponse update(@PathVariable UUID id,
                                     @Valid @RequestBody CreateRestaurantRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        service.delete(id);
    }
}
