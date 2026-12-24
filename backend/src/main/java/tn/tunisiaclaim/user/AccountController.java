package tn.tunisiaclaim.user;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.complaint.dto.ComplaintResponse;
import tn.tunisiaclaim.complaint.ComplaintService;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.notification.NotificationResponse;
import tn.tunisiaclaim.notification.NotificationService;
import tn.tunisiaclaim.restaurant.RestaurantRepository;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.dto.UpdateProfileRequest;
import tn.tunisiaclaim.user.dto.UserResponse;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Compte connecté : profil, mes réclamations, favoris, notifications. */
@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Compte", description = "Profil, mes réclamations, favoris, notifications")
public class AccountController {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final ComplaintService complaintService;
    private final NotificationService notificationService;
    private final FavoriteRepository favoriteRepository;
    private final RestaurantRepository restaurantRepository;
    private final VendorRepository vendorRepository;

    public AccountController(UserRepository userRepository, UserMapper userMapper,
                             ComplaintService complaintService, NotificationService notificationService,
                             FavoriteRepository favoriteRepository,
                             RestaurantRepository restaurantRepository,
                             VendorRepository vendorRepository) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.complaintService = complaintService;
        this.notificationService = notificationService;
        this.favoriteRepository = favoriteRepository;
        this.restaurantRepository = restaurantRepository;
        this.vendorRepository = vendorRepository;
    }

    @GetMapping
    public UserResponse me() {
        return userMapper.toResponse(currentUser());
    }

    @PutMapping
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        User user = currentUser();
        if (req.nom() != null && !req.nom().isBlank()) user.setNom(req.nom().trim());
        if (req.prenom() != null && !req.prenom().isBlank()) user.setPrenom(req.prenom().trim());
        if (req.ville() != null) user.setVille(req.ville());
        if (req.avatarUrl() != null) user.setAvatarUrl(req.avatarUrl());
        return userMapper.toResponse(userRepository.save(user));
    }

    @GetMapping("/complaints")
    public Page<ComplaintResponse> myComplaints(Pageable pageable) {
        return complaintService.myComplaints(pageable);
    }

    @PostMapping("/favorites/restaurants/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Suivre un restaurant")
    public void followRestaurant(@PathVariable UUID id) {
        if (!restaurantRepository.existsById(id)) {
            throw BusinessException.notFound("Restaurant", id);
        }
        toggleFavorite(Favorite.FavoriteType.RESTAURANT, id);
    }

    @PostMapping("/favorites/vendors/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Suivre un vendeur (fiche créée à l'Étape 5, suivi immédiat possible)")
    public void followVendor(@PathVariable UUID id) {
        if (!vendorRepository.existsById(id)) {
            throw BusinessException.notFound("Vendeur", id);
        }
        toggleFavorite(Favorite.FavoriteType.VENDOR, id);
    }

    @GetMapping("/favorites")
    public List<Map<String, Object>> favorites() {
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(currentUser().getId())
                .stream().map(f -> Map.<String, Object>of(
                        "id", f.getId(),
                        "type", f.getType().name(),
                        "targetId", f.getTargetId(),
                        "createdAt", f.getCreatedAt()
                )).toList();
    }

    @GetMapping("/notifications")
    public Page<NotificationResponse> notifications(Pageable pageable) {
        return notificationService.myNotifications(currentUser(), pageable);
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markNotificationsRead() {
        notificationService.markAllAsRead(currentUser());
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("unread", notificationService.unreadCount(currentUser()));
    }

    private void toggleFavorite(Favorite.FavoriteType type, UUID targetId) {
        User me = currentUser();
        favoriteRepository.findByUserIdAndTypeAndTargetId(me.getId(), type, targetId)
                .ifPresentOrElse(favoriteRepository::delete, () -> {
                    Favorite favorite = new Favorite();
                    favorite.setUser(me);
                    favorite.setType(type);
                    favorite.setTargetId(targetId);
                    favoriteRepository.save(favorite);
                });
    }

    private User currentUser() {
        var principal = SecurityUtils.requirePrincipal();
        return userRepository.findById(principal.userId())
                .orElseThrow(() -> BusinessException.unauthorized("Utilisateur introuvable"));
    }
}
