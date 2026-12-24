package tn.tunisiaclaim.vendor;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.vendor.dto.CreateVendorRequest;
import tn.tunisiaclaim.vendor.dto.VendorResponse;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/vendors")
@Tag(name = "Vendeurs en ligne", description = "Fiches vendeurs publiques (Module 2) + CRUD propriétaire/admin")
public class VendorController {

    private final VendorService service;

    public VendorController(VendorService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Liste publique filtrée (plateforme, ville, note min, recherche nom/URL)")
    public Page<VendorResponse> search(
            @RequestParam(required = false) VendorPlateforme plateforme,
            @RequestParam(required = false) String ville,
            @RequestParam(required = false) Double minNote,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20) Pageable pageable) {
        return service.search(plateforme, ville, minNote, q, pageable);
    }

    @GetMapping("/top-reliable")
    public List<VendorResponse> topReliable() {
        return service.topReliable();
    }

    @GetMapping("/top-worst")
    public List<VendorResponse> topWorst() {
        return service.topWorst();
    }

    @GetMapping("/{id}")
    public VendorResponse getById(@PathVariable UUID id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VendorResponse create(@Valid @RequestBody CreateVendorRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public VendorResponse update(@PathVariable UUID id, @Valid @RequestBody CreateVendorRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        service.delete(id);
    }

    @PostMapping("/{id}/verification-request")
    @Operation(summary = "Demander le badge Vérifié (VENDEUR propriétaire)")
    public VendorResponse requestVerification(@PathVariable UUID id) {
        return service.requestVerification(id);
    }
}
