package tn.tunisiaclaim.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.admin.dto.AbuseReportResponse;
import tn.tunisiaclaim.admin.dto.HandleAbuseRequest;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;
import tn.tunisiaclaim.complaint.AbuseReportRepository;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/abuse-reports")
@Tag(name = "Admin — signalements")
public class AdminAbuseController {

    private final AbuseReportRepository repository;

    public AdminAbuseController(AbuseReportRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    @Operation(summary = "Signalements non traités")
    public Page<AbuseReportResponse> pending(@PageableDefault(size = 20) Pageable pageable) {
        return repository.findByTraiteFalseOrderByCreatedAtDesc(pageable).map(AbuseReportResponse::from);
    }

    @PatchMapping("/{id}/handle")
    @Transactional
    @Operation(summary = "Marquer un signalement traité/non traité")
    public AbuseReportResponse handle(@PathVariable UUID id, @RequestBody HandleAbuseRequest req) {
        var report = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Signalement", id));
        report.setTraite(req.traite());
        return AbuseReportResponse.from(repository.save(report));
    }
}
