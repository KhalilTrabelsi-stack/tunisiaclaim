package tn.tunisiaclaim.dashboard;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.complaint.Complaint;
import tn.tunisiaclaim.complaint.ComplaintRepository;
import tn.tunisiaclaim.complaint.ComplaintStatus;
import tn.tunisiaclaim.restaurant.RestaurantRepository;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class VendorDashboardService {

    private final ComplaintRepository complaintRepository;
    private final RestaurantRepository restaurantRepository;
    private final VendorRepository vendorRepository;

    public VendorDashboardService(ComplaintRepository complaintRepository,
                                  RestaurantRepository restaurantRepository,
                                  VendorRepository vendorRepository) {
        this.complaintRepository = complaintRepository;
        this.restaurantRepository = restaurantRepository;
        this.vendorRepository = vendorRepository;
    }

    @Transactional(readOnly = true)
    public VendorOverviewResponse overview() {
        UUID ownerId = requireVendorOwnerId();
        Instant from = Instant.now().minus(30, ChronoUnit.DAYS);
        return new VendorOverviewResponse(
                count(ownerId, ComplaintStatus.EN_ATTENTE)
                        + count(ownerId, ComplaintStatus.PUBLIEE)
                        + count(ownerId, ComplaintStatus.RESOLUE)
                        + count(ownerId, ComplaintStatus.REJETEE),
                count(ownerId, ComplaintStatus.EN_ATTENTE),
                count(ownerId, ComplaintStatus.PUBLIEE),
                count(ownerId, ComplaintStatus.RESOLUE),
                count(ownerId, ComplaintStatus.REJETEE),
                restaurantRepository.findByOwnerIdOrderByNomAsc(ownerId).stream()
                        .map(r -> new VendorOverviewResponse.OwnedItem(r.getId(), r.getNom(), "RESTAURANT",
                                r.getNoteMoyenne(), r.getNombreReclamations())).toList(),
                vendorRepository.findByOwnerIdOrderByNomAsc(ownerId).stream()
                        .map(v -> new VendorOverviewResponse.OwnedItem(v.getId(), v.getNom(), "VENDOR",
                                v.getNoteMoyenne(), v.getNombreReclamations())).toList(),
                TimelinePoints.fromRows(complaintRepository.countReceivedTimelineSince(ownerId, from))
        );
    }

    @Transactional(readOnly = true)
    public Page<Complaint> received(Pageable pageable) {
        return complaintRepository.findReceivedByOwner(requireVendorOwnerId(), pageable);
    }

    private long count(UUID ownerId, ComplaintStatus statut) {
        return complaintRepository.countReceivedByOwnerAndStatut(ownerId, statut);
    }

    private UUID requireVendorOwnerId() {
        var principal = SecurityUtils.requirePrincipal();
        if (principal.role() != Role.VENDEUR && principal.role() != Role.ADMIN) {
            throw BusinessException.forbidden("Espace réservé aux vendeurs/restaurateurs");
        }
        return principal.userId();
    }
}
