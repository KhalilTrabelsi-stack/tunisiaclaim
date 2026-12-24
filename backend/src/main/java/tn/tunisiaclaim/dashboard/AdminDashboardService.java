package tn.tunisiaclaim.dashboard;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.complaint.AbuseReportRepository;
import tn.tunisiaclaim.complaint.ComplaintRepository;
import tn.tunisiaclaim.complaint.ComplaintStatus;
import tn.tunisiaclaim.restaurant.RestaurantRepository;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.user.UserRepository;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class AdminDashboardService {

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final VendorRepository vendorRepository;
    private final ComplaintRepository complaintRepository;
    private final AbuseReportRepository abuseReportRepository;

    public AdminDashboardService(UserRepository userRepository,
                                 RestaurantRepository restaurantRepository,
                                 VendorRepository vendorRepository,
                                 ComplaintRepository complaintRepository,
                                 AbuseReportRepository abuseReportRepository) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.vendorRepository = vendorRepository;
        this.complaintRepository = complaintRepository;
        this.abuseReportRepository = abuseReportRepository;
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse overview() {
        List<AdminOverviewResponse.CountItem> categories = new ArrayList<>();
        complaintRepository.countByCategorieResto().forEach(row ->
                categories.add(new AdminOverviewResponse.CountItem(String.valueOf(row[0]), toLong(row[1]))));
        complaintRepository.countByCategorieProduit().forEach(row ->
                categories.add(new AdminOverviewResponse.CountItem(String.valueOf(row[0]), toLong(row[1]))));

        Instant from = Instant.now().minus(30, ChronoUnit.DAYS);
        return new AdminOverviewResponse(
                userRepository.count(),
                userRepository.countByRole(Role.CLIENT),
                userRepository.countByRole(Role.VENDEUR),
                restaurantRepository.count(),
                vendorRepository.count(),
                complaintRepository.countByStatut(ComplaintStatus.EN_ATTENTE),
                complaintRepository.countByStatut(ComplaintStatus.PUBLIEE),
                complaintRepository.countByStatut(ComplaintStatus.RESOLUE),
                complaintRepository.countByStatut(ComplaintStatus.REJETEE),
                abuseReportRepository.countByTraiteFalse(),
                vendorRepository.countByVerificationDemandeeTrue(),
                categories,
                TimelinePoints.fromRows(complaintRepository.countTimelineSince(from))
        );
    }

    private long toLong(Object value) {
        return value instanceof Number n ? n.longValue() : 0L;
    }
}
