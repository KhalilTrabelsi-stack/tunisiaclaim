package tn.tunisiaclaim.restaurant;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;
import tn.tunisiaclaim.restaurant.dto.CreateRestaurantRequest;
import tn.tunisiaclaim.restaurant.dto.RestaurantResponse;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.user.User;
import tn.tunisiaclaim.user.UserRepository;

import java.util.List;
import java.util.UUID;

@Service
public class RestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;
    private final RestaurantMapper mapper;

    public RestaurantService(RestaurantRepository restaurantRepository,
                             UserRepository userRepository,
                             RestaurantMapper mapper) {
        this.restaurantRepository = restaurantRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public Page<RestaurantResponse> search(String ville, String cuisine, Double minNote, String q, Pageable pageable) {
        String v = blankToNull(ville);
        String c = blankToNull(cuisine);
        String query = blankToNull(q);
        return restaurantRepository.search(v, c, minNote, query, pageable).map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public RestaurantResponse getById(UUID id) {
        return mapper.toResponse(getEntity(id));
    }

    @Transactional(readOnly = true)
    public Restaurant getEntity(UUID id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant", id));
    }

    /**
     * Résout le restaurant d'une réclamation : fiche existante par id, sinon création
     * (ou réutilisation si nom+ville existent déjà) à partir des champs saisis par l'utilisateur.
     */
    @Transactional
    public Restaurant resolveForComplaint(UUID restaurantId, String nom, String ville, String adresse, String telephone) {
        if (restaurantId != null) {
            return getEntity(restaurantId);
        }
        if (nom == null || nom.isBlank() || ville == null || ville.isBlank()) {
            throw BusinessException.badRequest("Choisis un restaurant existant ou saisis le nom et la ville du nouveau restaurant");
        }
        String cleanNom = nom.trim();
        String cleanVille = ville.trim();
        return restaurantRepository.findFirstByNomIgnoreCaseAndVilleIgnoreCase(cleanNom, cleanVille)
                .orElseGet(() -> {
                    Restaurant restaurant = new Restaurant();
                    restaurant.setNom(cleanNom);
                    restaurant.setVille(cleanVille);
                    restaurant.setAdresse(adresse != null && !adresse.isBlank() ? adresse.trim() : null);
                    restaurant.setTelephone(telephone != null && !telephone.isBlank() ? telephone.trim() : null);
                    return restaurantRepository.save(restaurant);
                });
    }

    @Transactional
    public RestaurantResponse create(CreateRestaurantRequest req) {
        var principal = SecurityUtils.requirePrincipal();
        User current = loadCurrentUser();
        Restaurant restaurant = mapper.toEntity(req);
        if (principal.role() == Role.VENDEUR) {
            restaurant.setOwner(current);
        }
        restaurant = restaurantRepository.save(restaurant);
        return mapper.toResponse(restaurant);
    }

    @Transactional
    public RestaurantResponse update(UUID id, CreateRestaurantRequest req) {
        Restaurant restaurant = getEntity(id);
        var principal = SecurityUtils.requirePrincipal();
        boolean isAdmin = principal.role() == Role.ADMIN;
        boolean isOwner = restaurant.getOwner() != null
                && restaurant.getOwner().getId().equals(principal.userId());
        if (!isAdmin && !isOwner) {
            throw BusinessException.forbidden("Seul le propriétaire (ou un admin) peut modifier cette fiche");
        }
        apply(restaurant, req);
        return mapper.toResponse(restaurantRepository.save(restaurant));
    }

    @Transactional
    public void delete(UUID id) {
        Restaurant restaurant = getEntity(id); // ADMIN uniquement (SecurityConfig)
        restaurantRepository.delete(restaurant);
    }

    @Transactional(readOnly = true)
    public List<RestaurantResponse> topBest() {
        return restaurantRepository.findTopBest(org.springframework.data.domain.PageRequest.of(0, 10))
                .stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<RestaurantResponse> topWorst() {
        return restaurantRepository.findTopWorst(org.springframework.data.domain.PageRequest.of(0, 10))
                .stream().map(mapper::toResponse).toList();
    }

    public User loadCurrentUser() {
        var principal = SecurityUtils.requirePrincipal();
        return userRepository.findById(principal.userId())
                .orElseThrow(() -> BusinessException.unauthorized("Utilisateur introuvable"));
    }

    /** Recalcul note moyenne + compteur après modération (appelé par ComplaintService). */
    @Transactional
    public void recomputeStats(Restaurant restaurant, double avgNote, long count) {
        restaurant.setNoteMoyenne(java.math.BigDecimal.valueOf(avgNote).setScale(2, java.math.RoundingMode.HALF_UP));
        restaurant.setNombreReclamations(Math.toIntExact(count));
        restaurantRepository.save(restaurant);
    }

    private void apply(Restaurant r, CreateRestaurantRequest req) {
        r.setNom(req.nom());
        r.setVille(req.ville());
        r.setAdresse(req.adresse());
        r.setLatitude(req.latitude());
        r.setLongitude(req.longitude());
        r.setTelephone(req.telephone());
        r.setCuisineType(req.cuisineType());
        r.setDescription(req.description());
        r.setHorairesJson(req.horairesJson());
        r.setPhotoUrl(req.photoUrl());
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
