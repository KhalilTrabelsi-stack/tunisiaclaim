package tn.tunisiaclaim.dashboard;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.tunisiaclaim.complaint.Complaint;
import tn.tunisiaclaim.complaint.ComplaintService;
import tn.tunisiaclaim.complaint.dto.ComplaintResponse;

@RestController
@RequestMapping("/api/v1/vendor-dashboard")
@Tag(name = "Dashboard vendeur")
public class VendorDashboardController {

    private final VendorDashboardService service;
    private final ComplaintService complaintService;

    public VendorDashboardController(VendorDashboardService service, ComplaintService complaintService) {
        this.service = service;
        this.complaintService = complaintService;
    }

    @GetMapping("/overview")
    public VendorOverviewResponse overview() {
        return service.overview();
    }

    @GetMapping("/complaints")
    @Operation(summary = "Réclamations reçues sur mes fiches (réponse via /complaints/{id}/official-responses)")
    public Page<ComplaintResponse> received(@PageableDefault(size = 20) Pageable pageable) {
        // Mapping entité -> DTO via le service existant page par page n'existe pas :
        // on réutilise la recherche publique par fiches possédées en filtrant ici par page d'entités.
        Page<Complaint> page = service.received(pageable);
        return page.map(c -> complaintService.getById(c.getId()));
    }
}
