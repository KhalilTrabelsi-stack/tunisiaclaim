package tn.tunisiaclaim.stats;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.complaint.ComplaintRepository;
import tn.tunisiaclaim.complaint.ComplaintStatus;
import tn.tunisiaclaim.restaurant.RestaurantRepository;
import tn.tunisiaclaim.user.UserRepository;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.util.List;

@Service
public class PublicStatsService {

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final VendorRepository vendorRepository;
    private final ComplaintRepository complaintRepository;

    public PublicStatsService(UserRepository userRepository,
                              RestaurantRepository restaurantRepository,
                              VendorRepository vendorRepository,
                              ComplaintRepository complaintRepository) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.vendorRepository = vendorRepository;
        this.complaintRepository = complaintRepository;
    }

    @Transactional(readOnly = true)
    public PublicStatsResponse getStats() {
        return new PublicStatsResponse(
                userRepository.count(),
                restaurantRepository.count(),
                vendorRepository.count(),
                complaintRepository.countByStatutIn(List.of(ComplaintStatus.PUBLIEE, ComplaintStatus.RESOLUE)),
                complaintRepository.countByStatut(ComplaintStatus.EN_ATTENTE),
                complaintRepository.countByStatut(ComplaintStatus.RESOLUE),
                complaintRepository.countByStatut(ComplaintStatus.REJETEE)
        );
    }
}
