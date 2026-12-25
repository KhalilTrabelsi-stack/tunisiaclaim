package tn.tunisiaclaim.complaint;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;
import tn.tunisiaclaim.complaint.dto.*;
import tn.tunisiaclaim.notification.NotificationService;
import tn.tunisiaclaim.notification.NotificationType;
import tn.tunisiaclaim.restaurant.Restaurant;
import tn.tunisiaclaim.restaurant.RestaurantService;
import tn.tunisiaclaim.security.RateLimiterService;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.storage.StorageService;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.user.User;
import tn.tunisiaclaim.vendor.OnlineVendor;
import tn.tunisiaclaim.vendor.VendorRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class ComplaintService {

    private static final List<ComplaintStatus> PUBLIC_STATUSES =
            List.of(ComplaintStatus.PUBLIEE, ComplaintStatus.RESOLUE);
    private static final int MAX_PHOTOS = 5;

    private final ComplaintRepository complaintRepository;
    private final ComplaintPhotoRepository photoRepository;
    private final ComplaintCommentRepository commentRepository;
    private final ComplaintConfirmationRepository confirmationRepository;
    private final OfficialResponseRepository officialResponseRepository;
    private final AbuseReportRepository abuseReportRepository;
    private final RestaurantService restaurantService;
    private final VendorRepository vendorRepository;
    private final StorageService storageService;
    private final NotificationService notificationService;
    private final RateLimiterService rateLimiter;

    public ComplaintService(ComplaintRepository complaintRepository,
                            ComplaintPhotoRepository photoRepository,
                            ComplaintCommentRepository commentRepository,
                            ComplaintConfirmationRepository confirmationRepository,
                            OfficialResponseRepository officialResponseRepository,
                            AbuseReportRepository abuseReportRepository,
                            RestaurantService restaurantService,
                            VendorRepository vendorRepository,
                            StorageService storageService,
                            NotificationService notificationService,
                            RateLimiterService rateLimiter) {
        this.complaintRepository = complaintRepository;
        this.photoRepository = photoRepository;
        this.commentRepository = commentRepository;
        this.confirmationRepository = confirmationRepository;
        this.officialResponseRepository = officialResponseRepository;
        this.abuseReportRepository = abuseReportRepository;
        this.restaurantService = restaurantService;
        this.vendorRepository = vendorRepository;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.rateLimiter = rateLimiter;
    }

    // ---------------------------------------------------------------- dépôt

    @Transactional
    public ComplaintResponse createRestaurantComplaint(CreateRestaurantComplaintRequest req,
                                                       List<MultipartFile> files) {
        User author = restaurantService.loadCurrentUser();
        rateLimiter.check("complaint-create:" + author.getId(), 5, Duration.ofHours(1));

        List<MultipartFile> safeFiles = files == null ? List.of()
                : files.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (safeFiles.size() > MAX_PHOTOS) {
            throw BusinessException.badRequest("Maximum " + MAX_PHOTOS + " photos par réclamation");
        }
        if (req.dateVisite() != null && req.dateVisite().isAfter(LocalDate.now())) {
            throw BusinessException.badRequest("La date de visite ne peut pas être dans le futur");
        }

        Restaurant restaurant = restaurantService.resolveForComplaint(
                req.restaurantId(), req.nouveauRestaurantNom(), req.nouveauRestaurantVille(),
                req.nouveauRestaurantAdresse(), req.nouveauRestaurantTelephone());

        Complaint complaint = new Complaint();
        complaint.setUser(author);
        complaint.setType(ComplaintType.RESTAURANT);
        complaint.setRestaurant(restaurant);
        complaint.setCategorieResto(req.categorieResto());
        complaint.setNote(req.note());
        complaint.setDescription(req.description().trim());
        complaint.setDateVisite(req.dateVisite());
        complaint.setMontant(req.montant());
        complaint.setStatut(ComplaintStatus.EN_ATTENTE); // modération obligatoire avant publication
        complaint = complaintRepository.saveAndFlush(complaint);
        persistPhotos(complaint, safeFiles);
        return toResponse(complaint);
    }

    @Transactional
    public ComplaintResponse createProductComplaint(CreateProductComplaintRequest req,
                                                    List<MultipartFile> files) {
        User author = restaurantService.loadCurrentUser();
        rateLimiter.check("complaint-create:" + author.getId(), 5, Duration.ofHours(1));

        List<MultipartFile> safeFiles = files == null ? List.of()
                : files.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (safeFiles.size() > MAX_PHOTOS) {
            throw BusinessException.badRequest("Maximum " + MAX_PHOTOS + " photos par réclamation");
        }
        if (req.dateAchat() != null && req.dateAchat().isAfter(LocalDate.now())) {
            throw BusinessException.badRequest("La date d'achat ne peut pas être dans le futur");
        }
        boolean contacte = Boolean.TRUE.equals(req.vendeurContacte());
        if (contacte && (req.reponseVendeur() == null || req.reponseVendeur().isBlank())) {
            throw BusinessException.badRequest("Si tu as contacté le vendeur, décris la réponse obtenue");
        }

        OnlineVendor vendor;
        if (req.vendorId() != null) {
            vendor = vendorRepository.findById(req.vendorId())
                    .orElseThrow(() -> new ResourceNotFoundException("Vendeur", req.vendorId()));
        } else {
            if (req.nouveauVendeurNom() == null || req.nouveauVendeurNom().isBlank()
                    || req.nouveauVendeurPlateforme() == null) {
                throw BusinessException.badRequest("Choisis un vendeur existant ou saisis le nom et la plateforme du nouveau vendeur");
            }
            String cleanNom = req.nouveauVendeurNom().trim();
            vendor = vendorRepository
                    .findFirstByNomIgnoreCaseAndPlateforme(cleanNom, req.nouveauVendeurPlateforme())
                    .orElseGet(() -> {
                        OnlineVendor nouveau = new OnlineVendor();
                        nouveau.setNom(cleanNom);
                        nouveau.setPlateforme(req.nouveauVendeurPlateforme());
                        nouveau.setVille(req.nouveauVendeurVille() != null && !req.nouveauVendeurVille().isBlank()
                                ? req.nouveauVendeurVille().trim() : null);
                        nouveau.setUrl(req.nouveauVendeurUrl() != null && !req.nouveauVendeurUrl().isBlank()
                                ? req.nouveauVendeurUrl().trim() : null);
                        return vendorRepository.save(nouveau);
                    });
        }

        Complaint complaint = new Complaint();
        complaint.setUser(author);
        complaint.setType(ComplaintType.PRODUIT);
        complaint.setVendor(vendor);
        complaint.setCategorieProduit(req.categorieProduit());
        complaint.setNote(req.note());
        complaint.setDescription(req.description().trim());
        complaint.setProduitNom(req.produitNom().trim());
        complaint.setPrixPaye(req.prixPaye());
        complaint.setDateAchat(req.dateAchat());
        complaint.setModePaiement(req.modePaiement());
        complaint.setVendeurContacte(req.vendeurContacte());
        complaint.setReponseVendeur(contacte ? req.reponseVendeur().trim() : null);
        complaint.setStatut(ComplaintStatus.EN_ATTENTE); // modération obligatoire avant publication
        complaint = complaintRepository.saveAndFlush(complaint);
        persistPhotos(complaint, safeFiles);
        return toResponse(complaint);
    }

    /** Upload MinIO + lignes complaint_photos, avec compensation si un upload échoue. */
    private void persistPhotos(Complaint complaint, List<MultipartFile> files) {
        List<String> uploadedUrls = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                String url = storageService.uploadComplaintPhoto(complaint.getId().toString(), file);
                uploadedUrls.add(url);
                ComplaintPhoto photo = new ComplaintPhoto();
                photo.setComplaint(complaint);
                photo.setUrl(url);
                photoRepository.save(photo);
            }
        } catch (RuntimeException e) {
            uploadedUrls.forEach(storageService::deleteByUrl);
            throw e;
        }
    }

    // ------------------------------------------------------------- lecture

    @Transactional(readOnly = true)
    public Page<ComplaintResponse> searchPublic(ComplaintType type, UUID restaurantId, UUID vendorId,
                                                RestaurantCategory catResto, ProductCategory catProduit,
                                                PaymentMethod paiement, String q, Pageable pageable) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        return complaintRepository.searchPublic(type, PUBLIC_STATUSES, restaurantId, vendorId,
                catResto, catProduit, paiement, query, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getById(UUID id) {
        return toResponse(getVisible(id));
    }

    @Transactional(readOnly = true)
    public Complaint getVisible(UUID id) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Réclamation", id));
        if (!isVisible(complaint)) {
            throw new ResourceNotFoundException("Réclamation", id); // ne pas révéler les EN_ATTENTE d'autrui
        }
        return complaint;
    }

    @Transactional(readOnly = true)
    public boolean isVisible(Complaint complaint) {
        if (PUBLIC_STATUSES.contains(complaint.getStatut())) return true;
        return SecurityUtils.currentPrincipal().map(p ->
                p.role() == Role.ADMIN
                        || p.userId().equals(complaint.getUser().getId())
                        || isTargetOwner(complaint, p.userId())
        ).orElse(false);
    }

    @Transactional(readOnly = true)
    public Page<ComplaintResponse> myComplaints(Pageable pageable) {
        User me = restaurantService.loadCurrentUser();
        return complaintRepository.findByUserIdOrderByCreatedAtDesc(me.getId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ComplaintResponse> pendingForAdmin(Pageable pageable) {
        return complaintRepository.findByStatutOrderByCreatedAtDesc(ComplaintStatus.EN_ATTENTE, pageable)
                .map(this::toResponse);
    }

    // ----------------------------------------------------------- mes actions

    @Transactional
    public ComplaintResponse markResolvedMine(UUID id) {
        Complaint complaint = getVisible(id);
        User me = restaurantService.loadCurrentUser();
        if (!complaint.getUser().getId().equals(me.getId())) {
            throw BusinessException.forbidden("Seul l'auteur peut marquer sa réclamation résolue");
        }
        if (complaint.getStatut() != ComplaintStatus.PUBLIEE) {
            throw BusinessException.badRequest("Seule une réclamation publiée peut passer en résolue");
        }
        complaint.setStatut(ComplaintStatus.RESOLUE);
        complaintRepository.save(complaint);
        recomputeStats(complaint);
        return toResponse(complaint);
    }

    @Transactional
    public void deleteMine(UUID id) {
        Complaint complaint = getVisible(id);
        User me = restaurantService.loadCurrentUser();
        var principal = SecurityUtils.requirePrincipal();
        if (!complaint.getUser().getId().equals(me.getId()) && principal.role() != Role.ADMIN) {
            throw BusinessException.forbidden("Seul l'auteur (ou un admin) peut supprimer cette réclamation");
        }
        photoRepository.findByComplaintIdOrderByCreatedAtAsc(id)
                .forEach(p -> storageService.deleteByUrl(p.getUrl()));
        complaintRepository.delete(complaint);
        recomputeStats(complaint);
    }

    // -------------------------------------------------------------- admin

    @Transactional
    public ComplaintResponse moderate(UUID id, ModerateComplaintRequest req) {
        if (req.statut() == ComplaintStatus.EN_ATTENTE) {
            throw BusinessException.badRequest("Statut de modération invalide : EN_ATTENTE");
        }
        if (req.statut() == ComplaintStatus.REJETEE
                && (req.motifRejet() == null || req.motifRejet().isBlank())) {
            throw BusinessException.badRequest("Un motif est obligatoire pour rejeter une réclamation");
        }
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Réclamation", id));
        complaint.setStatut(req.statut());
        complaint.setMotifRejet(req.statut() == ComplaintStatus.REJETEE ? req.motifRejet().trim() : null);
        complaintRepository.save(complaint);
        recomputeStats(complaint);

        String kind = complaint.getType() == ComplaintType.PRODUIT ? "produit" : "restaurant";
        String message = switch (req.statut()) {
            case PUBLIEE -> "Ta réclamation " + kind + " a été publiée.";
            case RESOLUE -> "Ta réclamation " + kind + " a été marquée résolue.";
            case REJETEE -> "Ta réclamation a été rejetée : " + req.motifRejet();
            case EN_ATTENTE -> "";
        };
        notificationService.notify(complaint.getUser(), NotificationType.COMPLAINT_MODEREE, message, complaint);
        return toResponse(complaint);
    }

    // ---------------------------------------------------------- engagement

    @Transactional
    public CommentResponse addComment(UUID complaintId, CreateCommentRequest req) {
        Complaint complaint = getVisible(complaintId);
        requirePublished(complaint);
        User author = restaurantService.loadCurrentUser();
        rateLimiter.check("comment:" + author.getId(), 20, Duration.ofMinutes(1));

        ComplaintComment comment = new ComplaintComment();
        comment.setComplaint(complaint);
        comment.setUser(author);
        comment.setTexte(req.texte().trim());
        comment = commentRepository.save(comment);

        if (!complaint.getUser().getId().equals(author.getId())) {
            notificationService.notify(complaint.getUser(), NotificationType.NOUVEAU_COMMENTAIRE,
                    "Nouveau commentaire sur ta réclamation.", complaint);
        }
        return toCommentResponse(comment);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> listComments(UUID complaintId) {
        getVisible(complaintId);
        return commentRepository.findByComplaintIdOrderByCreatedAtAsc(complaintId)
                .stream().map(this::toCommentResponse).toList();
    }

    @Transactional
    public ConfirmationResult toggleConfirmation(UUID complaintId) {
        Complaint complaint = getVisible(complaintId);
        requirePublished(complaint);
        User me = restaurantService.loadCurrentUser();

        var existing = confirmationRepository.findByComplaintIdAndUserId(complaintId, me.getId());
        boolean confirmed;
        if (existing.isPresent()) {
            confirmationRepository.delete(existing.get());
            confirmed = false;
        } else {
            ComplaintConfirmation confirmation = new ComplaintConfirmation();
            confirmation.setComplaint(complaint);
            confirmation.setUser(me);
            confirmationRepository.save(confirmation);
            confirmed = true;
            if (!complaint.getUser().getId().equals(me.getId())) {
                notificationService.notify(complaint.getUser(), NotificationType.CONFIRMATION_RECUE,
                        "Quelqu'un a confirmé ta réclamation (moi aussi).", complaint);
            }
        }
        return new ConfirmationResult(confirmed, confirmationRepository.countByComplaintId(complaintId));
    }

    @Transactional
    public void reportAbuse(UUID complaintId, ReportAbuseRequest req) {
        Complaint complaint = getVisible(complaintId);
        User me = restaurantService.loadCurrentUser();
        AbuseReport report = new AbuseReport();
        report.setComplaint(complaint);
        report.setUser(me);
        report.setRaison(req.raison().trim());
        abuseReportRepository.save(report);
    }

    // -------------------------------------------------- réponses officielles

    @Transactional
    public OfficialResponseView addOfficialResponse(UUID complaintId, OfficialResponseRequest req) {
        Complaint complaint = getVisible(complaintId);
        requirePublished(complaint);
        User me = restaurantService.loadCurrentUser();
        if (me.getRole() != Role.VENDEUR || !isTargetOwner(complaint, me.getId())) {
            throw BusinessException.forbidden("Seul le propriétaire de la fiche peut répondre officiellement");
        }
        OfficialResponse response = new OfficialResponse();
        response.setComplaint(complaint);
        response.setUser(me);
        response.setMessage(req.message().trim());
        response = officialResponseRepository.save(response);

        notificationService.notify(complaint.getUser(), NotificationType.REPONSE_OFFICIELLE,
                "Réponse officielle reçue pour ta réclamation.", complaint);
        return new OfficialResponseView(response.getId(), response.getMessage(), response.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<OfficialResponseView> listOfficialResponses(UUID complaintId) {
        getVisible(complaintId);
        return officialResponseRepository.findByComplaintIdOrderByCreatedAtAsc(complaintId)
                .stream().map(r -> new OfficialResponseView(r.getId(), r.getMessage(), r.getCreatedAt())).toList();
    }

    // ------------------------------------------------------------- helpers

    private void requirePublished(Complaint complaint) {
        if (!PUBLIC_STATUSES.contains(complaint.getStatut())) {
            throw BusinessException.badRequest("Réclamation non publiée (en attente de modération)");
        }
    }

    private boolean isTargetOwner(Complaint complaint, UUID userId) {
        if (complaint.getRestaurant() != null && complaint.getRestaurant().getOwner() != null) {
            return complaint.getRestaurant().getOwner().getId().equals(userId);
        }
        if (complaint.getVendor() != null && complaint.getVendor().getOwner() != null) {
            return complaint.getVendor().getOwner().getId().equals(userId);
        }
        return false;
    }

    /** Note moyenne + compteur dénormalisés (PUBLIEE/RESOLUE uniquement), après chaque modération. */
    @Transactional
    public void recomputeStats(Complaint complaint) {
        if (complaint.getRestaurant() != null) {
            Double avg = complaintRepository.averageNoteForRestaurant(complaint.getRestaurant().getId(), PUBLIC_STATUSES);
            long count = complaintRepository.countByRestaurantIdAndStatutIn(complaint.getRestaurant().getId(), PUBLIC_STATUSES);
            restaurantService.recomputeStats(complaint.getRestaurant(), avg == null ? 0.0 : avg, count);
        } else if (complaint.getVendor() != null) {
            OnlineVendor vendor = complaint.getVendor();
            Double avg = complaintRepository.averageNoteForVendor(vendor.getId(), PUBLIC_STATUSES);
            long count = complaintRepository.countByVendorIdAndStatutIn(vendor.getId(), PUBLIC_STATUSES);
            vendor.setNoteMoyenne(BigDecimal.valueOf(avg == null ? 0.0 : avg).setScale(2, RoundingMode.HALF_UP));
            vendor.setNombreReclamations(Math.toIntExact(count));
            vendorRepository.save(vendor);
        }
    }

    private CommentResponse toCommentResponse(ComplaintComment comment) {
        return new CommentResponse(comment.getId(), comment.getUser().getId(),
                comment.getUser().getPrenom(), comment.getUser().getNom(),
                comment.getTexte(), comment.getCreatedAt());
    }

    private ComplaintResponse toResponse(Complaint c) {
        List<String> photos = photoRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId())
                .stream().map(ComplaintPhoto::getUrl).toList();
        boolean mine = SecurityUtils.currentPrincipal()
                .map(p -> confirmationRepository.existsByComplaintIdAndUserId(c.getId(), p.userId()))
                .orElse(false);
        return new ComplaintResponse(
                c.getId(),
                c.getUser().getId(), c.getUser().getNom(), c.getUser().getPrenom(),
                c.getType(),
                c.getRestaurant() != null ? c.getRestaurant().getId() : null,
                c.getRestaurant() != null ? c.getRestaurant().getNom() : null,
                c.getVendor() != null ? c.getVendor().getId() : null,
                c.getVendor() != null ? c.getVendor().getNom() : null,
                c.getNote(), c.getDescription(),
                c.getCategorieResto(), c.getDateVisite(), c.getMontant(),
                c.getCategorieProduit(), c.getProduitNom(), c.getPrixPaye(),
                c.getDateAchat(), c.getModePaiement(), c.getVendeurContacte(), c.getReponseVendeur(),
                c.getStatut(),
                photos,
                confirmationRepository.countByComplaintId(c.getId()),
                commentRepository.countByComplaintId(c.getId()),
                mine,
                c.getCreatedAt(), c.getUpdatedAt());
    }
}
