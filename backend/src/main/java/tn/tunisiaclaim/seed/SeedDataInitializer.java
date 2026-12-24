package tn.tunisiaclaim.seed;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import tn.tunisiaclaim.restaurant.Restaurant;
import tn.tunisiaclaim.restaurant.RestaurantRepository;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.user.User;
import tn.tunisiaclaim.user.UserRepository;
import tn.tunisiaclaim.vendor.OnlineVendor;
import tn.tunisiaclaim.vendor.VendorPlateforme;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Données démo fictives — profil Spring `seed` UNIQUEMENT (jamais en prod).
 * Lancement : --spring.profiles.active=seed (voir docs/03-backend-module1.md).
 */
@Component
@Profile("seed")
public class SeedDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedDataInitializer.class);

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final VendorRepository vendorRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${SEED_ADMIN_PASSWORD:admin12345}")
    private String adminPassword;

    @Value("${SEED_DEMO_PASSWORD:demo12345}")
    private String demoPassword;

    public SeedDataInitializer(UserRepository userRepository,
                               RestaurantRepository restaurantRepository,
                               VendorRepository vendorRepository,
                               PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.restaurantRepository = restaurantRepository;
        this.vendorRepository = vendorRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        User admin = ensureUser("admin@tunisiaclaim.tn", "Admin", "TunisiaClaim", "Tunis", Role.ADMIN, adminPassword);
        ensureUser("client@demo.tn", "Mohamed", "Client", "Sfax", Role.CLIENT, demoPassword);
        User vendeur = ensureUser("vendeur@demo.tn", "Sami", "Vendeur", "Tunis", Role.VENDEUR, demoPassword);
        log.warn("SEED démo — admin: {} / client@demo.tn / vendeur@demo.tn (mots de passe démo, à changer)", admin.getEmail());

        if (restaurantRepository.count() == 0) {
            restaurantRepository.saveAll(List.of(
                    restaurant("Le Palmier d'Or", "Sfax", "12 avenue Habib Bourguiba, Sfax", "tunisienne-prix-moyen", vendeur,
                            "Cuisine tunisienne traditionnelle (fiche fictive de démonstration)."),
                    restaurant("Saveurs du Lac", "Ariana", "Résidence Les Jasmins, Ariana", "grillades", vendeur,
                            "Grillades et poissons (fiche fictive de démonstration)."),
                    restaurant("Café des Oliviers", "Sousse", "Corniche, Sousse", "café-brasserie", null,
                            "Café et snacks face à la mer (fiche fictive de démonstration)."),
                    restaurant("Dar Couscous", "Tunis", "5 rue de la Médina, Tunis", "tunisienne", null,
                            "Couscous et plats maison (fiche fictive de démonstration).")
            ));
            log.info("SEED : 4 restaurants fictifs créés");
        }

        if (vendorRepository.count() == 0) {
            vendorRepository.saveAll(List.of(
                    vendor("Boutique El Baraka (démo)", VendorPlateforme.FACEBOOK,
                            "https://www.facebook.com/boutique.elbaraka.demo", "Tunis", vendeur,
                            "Mode et accessoires — page fictive de démonstration."),
                    vendor("Souk Phone TN (démo)", VendorPlateforme.INSTAGRAM,
                            "https://www.instagram.com/soukphone.tn.demo", "Sfax", vendeur,
                            "Téléphones et accessoires — compte fictif de démonstration."),
                    vendor("MegaStoreTN (démo)", VendorPlateforme.SITE_WEB,
                            "https://www.megastoretn.example", "Ariana", null,
                            "Électroménager en ligne — site fictif de démonstration.")
            ));
            log.info("SEED : 3 vendeurs fictifs créés");
        }
    }

    private OnlineVendor vendor(String nom, VendorPlateforme plateforme, String url, String ville,
                                User owner, String description) {
        OnlineVendor v = new OnlineVendor();
        v.setNom(nom);
        v.setPlateforme(plateforme);
        v.setUrl(url);
        v.setVille(ville);
        v.setDescription(description);
        v.setOwner(owner);
        return v;
    }

    private User ensureUser(String email, String prenom, String nom, String ville, Role role, String password) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPrenom(prenom);
            user.setNom(nom);
            user.setVille(ville);
            user.setRole(role);
            user.setPasswordHash(passwordEncoder.encode(password));
            return userRepository.save(user);
        });
    }

    private Restaurant restaurant(String nom, String ville, String adresse, String cuisine, User owner, String description) {
        Restaurant r = new Restaurant();
        r.setNom(nom);
        r.setVille(ville);
        r.setAdresse(adresse);
        r.setTelephone("+216 70 000 000");
        r.setCuisineType(cuisine);
        r.setDescription(description);
        r.setHorairesJson(Map.of("lun-sam", "09:00-23:00", "dim", "10:00-22:00"));
        r.setLatitude(new BigDecimal("34.740000"));
        r.setLongitude(new BigDecimal("10.760000"));
        r.setOwner(owner);
        return r;
    }
}
