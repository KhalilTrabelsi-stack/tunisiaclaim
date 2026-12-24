package tn.tunisiaclaim.complaint;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.complaint.dto.ComplaintResponse;
import tn.tunisiaclaim.complaint.dto.ModerateComplaintRequest;

import java.util.UUID;

/** Modération de base (Étape 3) — dashboard admin complet : Étape 7. Accès ADMIN via SecurityConfig. */
@RestController
@RequestMapping("/api/v1/admin/complaints")
@Tag(name = "Admin — modération")
public class AdminComplaintController {

    private final ComplaintService service;

    public AdminComplaintController(ComplaintService service) {
        this.service = service;
    }

    @GetMapping("/pending")
    @Operation(summary = "Réclamations EN_ATTENTE à modérer")
    public Page<ComplaintResponse> pending(@PageableDefault(size = 20) Pageable pageable) {
        return service.pendingForAdmin(pageable);
    }

    @PatchMapping("/{id}/moderate")
    @Operation(summary = "Publier / résoudre / rejeter (motif requis si rejet)")
    public ComplaintResponse moderate(@PathVariable UUID id,
                                      @Valid @RequestBody ModerateComplaintRequest request) {
        return service.moderate(id, request);
    }
}
