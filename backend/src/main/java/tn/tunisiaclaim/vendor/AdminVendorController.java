package tn.tunisiaclaim.vendor;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.vendor.dto.VerifyVendorRequest;
import tn.tunisiaclaim.vendor.dto.VendorResponse;

import java.util.UUID;

/** Validation du badge Vérifié (base Étape 5 — dashboard admin complet Étape 7). Accès ADMIN via SecurityConfig. */
@RestController
@RequestMapping("/api/v1/admin/vendors")
@Tag(name = "Admin — vendeurs")
public class AdminVendorController {

    private final VendorService service;

    public AdminVendorController(VendorService service) {
        this.service = service;
    }

    @PatchMapping("/{id}/verify")
    @Operation(summary = "Accorder ou retirer le badge Vérifié")
    public VendorResponse setVerified(@PathVariable UUID id, @RequestBody VerifyVendorRequest req) {
        return service.setVerified(id, req.verifie());
    }
}
