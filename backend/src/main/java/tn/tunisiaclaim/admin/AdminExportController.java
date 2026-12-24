package tn.tunisiaclaim.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.tunisiaclaim.complaint.Complaint;
import tn.tunisiaclaim.complaint.ComplaintRepository;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/exports")
@Tag(name = "Admin — exports")
public class AdminExportController {

    private final ComplaintRepository complaintRepository;

    public AdminExportController(ComplaintRepository complaintRepository) {
        this.complaintRepository = complaintRepository;
    }

    @GetMapping(value = "/complaints.csv", produces = "text/csv;charset=UTF-8")
    @Transactional(readOnly = true)
    @Operation(summary = "Export CSV de toutes les réclamations")
    public ResponseEntity<byte[]> exportComplaints() {
        List<Complaint> all = complaintRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        StringBuilder csv = new StringBuilder();
        csv.append("id,type,cible,categorie,note,statut,auteur_email,date_creation\n");
        for (Complaint c : all) {
            String target = c.getType().name().equals("RESTAURANT")
                    ? (c.getRestaurant() != null ? c.getRestaurant().getNom() : "")
                    : (c.getVendor() != null ? c.getVendor().getNom() : "");
            String category = c.getCategorieResto() != null ? c.getCategorieResto().name()
                    : (c.getCategorieProduit() != null ? c.getCategorieProduit().name() : "");
            csv.append(String.join(",",
                    esc(c.getId().toString()),
                    esc(c.getType().name()),
                    esc(target),
                    esc(category),
                    String.valueOf(c.getNote()),
                    esc(c.getStatut().name()),
                    esc(c.getUser().getEmail()),
                    esc(String.valueOf(c.getCreatedAt()))
            )).append("\n");
        }
        byte[] body = ("\uFEFF" + csv).getBytes(StandardCharsets.UTF_8); // BOM : Excel FR heureux
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"tunisiaclaim-reclamations.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(body);
    }

    private String esc(String value) {
        if (value == null) return "";
        boolean needsQuotes = value.contains(",") || value.contains("\"") || value.contains("\n");
        String escaped = value.replace("\"", "\"\"");
        return needsQuotes ? "\"" + escaped + "\"" : escaped;
    }
}
