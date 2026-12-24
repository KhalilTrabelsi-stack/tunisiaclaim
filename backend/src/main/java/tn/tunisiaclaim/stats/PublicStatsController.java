package tn.tunisiaclaim.stats;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Stats publiques")
public class PublicStatsController {

    private final PublicStatsService service;

    public PublicStatsController(PublicStatsService service) {
        this.service = service;
    }

    @GetMapping("/stats")
    @Operation(summary = "Statistiques globales publiques (accueil)")
    public PublicStatsResponse stats() {
        return service.getStats();
    }
}
