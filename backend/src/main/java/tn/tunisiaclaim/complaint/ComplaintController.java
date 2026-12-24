package tn.tunisiaclaim.complaint;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.tunisiaclaim.complaint.dto.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/complaints")
@Tag(name = "Réclamations", description = "Dépôt, lecture publique, commentaires, confirmations, réponses officielles")
public class ComplaintController {

    private final ComplaintService service;

    public ComplaintController(ComplaintService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Liste publique paginée (statuts PUBLIEE/RESOLUE uniquement)")
    public Page<ComplaintResponse> list(
            @RequestParam(required = false) ComplaintType type,
            @RequestParam(required = false) UUID restaurantId,
            @RequestParam(required = false) UUID vendorId,
            @RequestParam(required = false) RestaurantCategory categorieResto,
            @RequestParam(required = false) ProductCategory categorieProduit,
            @RequestParam(required = false) PaymentMethod modePaiement,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20) Pageable pageable) {
        return service.searchPublic(type, restaurantId, vendorId, categorieResto, categorieProduit,
                modePaiement, q, pageable);
    }

    @GetMapping("/{id}")
    public ComplaintResponse getById(@PathVariable UUID id) {
        return service.getById(id);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Déposer une réclamation restaurant (multipart : complaint JSON + files ≤ 5 photos)")
    public ComplaintResponse createRestaurant(
            @RequestPart("complaint") @Valid CreateRestaurantComplaintRequest request,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        return service.createRestaurantComplaint(request, files);
    }

    @PostMapping(value = "/product", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Déposer une réclamation produit en ligne (multipart : complaint JSON + files ≤ 5 photos)")
    public ComplaintResponse createProduct(
            @RequestPart("complaint") @Valid CreateProductComplaintRequest request,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        return service.createProductComplaint(request, files);
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse addComment(@PathVariable UUID id,
                                      @Valid @RequestBody CreateCommentRequest request) {
        return service.addComment(id, request);
    }

    @GetMapping("/{id}/comments")
    public List<CommentResponse> listComments(@PathVariable UUID id) {
        return service.listComments(id);
    }

    @PostMapping("/{id}/confirmations")
    @Operation(summary = "Confirmer « moi aussi » (toggle)")
    public ConfirmationResult toggleConfirmation(@PathVariable UUID id) {
        return service.toggleConfirmation(id);
    }

    @PostMapping("/{id}/report-abuse")
    @ResponseStatus(HttpStatus.CREATED)
    public void reportAbuse(@PathVariable UUID id, @Valid @RequestBody ReportAbuseRequest request) {
        service.reportAbuse(id, request);
    }

    @PostMapping("/{id}/official-responses")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Réponse officielle (VENDEUR propriétaire de la fiche)")
    public OfficialResponseView addOfficialResponse(@PathVariable UUID id,
                                                    @Valid @RequestBody OfficialResponseRequest request) {
        return service.addOfficialResponse(id, request);
    }

    @GetMapping("/{id}/official-responses")
    public List<OfficialResponseView> listOfficialResponses(@PathVariable UUID id) {
        return service.listOfficialResponses(id);
    }

    @PostMapping("/{id}/resolve-mine")
    public ComplaintResponse resolveMine(@PathVariable UUID id) {
        return service.markResolvedMine(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMine(@PathVariable UUID id) {
        service.deleteMine(id);
    }
}
