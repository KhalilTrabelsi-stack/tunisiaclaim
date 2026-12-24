package tn.tunisiaclaim.vendor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.Role;
import tn.tunisiaclaim.user.User;
import tn.tunisiaclaim.user.UserRepository;
import tn.tunisiaclaim.vendor.dto.CreateVendorRequest;
import tn.tunisiaclaim.vendor.dto.VendorResponse;

import java.util.List;
import java.util.UUID;

@Service
public class VendorService {

    private final VendorRepository vendorRepository;
    private final UserRepository userRepository;
    private final VendorMapper mapper;

    public VendorService(VendorRepository vendorRepository, UserRepository userRepository, VendorMapper mapper) {
        this.vendorRepository = vendorRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public Page<VendorResponse> search(VendorPlateforme plateforme, String ville, Double minNote, String q, Pageable pageable) {
        return vendorRepository.search(plateforme, blankToNull(ville), minNote, blankToNull(q), pageable)
                .map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public VendorResponse getById(UUID id) {
        return mapper.toResponse(getEntity(id));
    }

    @Transactional(readOnly = true)
    public OnlineVendor getEntity(UUID id) {
        return vendorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vendeur", id));
    }

    @Transactional
    public VendorResponse create(CreateVendorRequest req) {
        var principal = SecurityUtils.requirePrincipal();
        OnlineVendor vendor = mapper.toEntity(req);
        if (principal.role() == Role.VENDEUR) {
            vendor.setOwner(loadCurrentUser());
        }
        return mapper.toResponse(vendorRepository.save(vendor));
    }

    @Transactional
    public VendorResponse update(UUID id, CreateVendorRequest req) {
        OnlineVendor vendor = getEntity(id);
        requireOwnerOrAdmin(vendor, "Seul le propriétaire (ou un admin) peut modifier cette fiche vendeur");
        vendor.setNom(req.nom());
        vendor.setPlateforme(req.plateforme());
        vendor.setUrl(req.url());
        vendor.setDescription(req.description());
        vendor.setVille(req.ville());
        vendor.setPhotoUrl(req.photoUrl());
        return mapper.toResponse(vendorRepository.save(vendor));
    }

    @Transactional
    public void delete(UUID id) {
        vendorRepository.delete(getEntity(id)); // ADMIN uniquement (SecurityConfig)
    }

    /** Demande de badge Vérifié par le vendeur propriétaire — validée ensuite par un admin. */
    @Transactional
    public VendorResponse requestVerification(UUID id) {
        OnlineVendor vendor = getEntity(id);
        requireOwnerOrAdmin(vendor, "Seul le propriétaire peut demander le badge Vérifié");
        if (vendor.isVerifie()) {
            throw BusinessException.badRequest("Ce vendeur est déjà vérifié");
        }
        vendor.setVerificationDemandee(true);
        return mapper.toResponse(vendorRepository.save(vendor));
    }

    /** Validation admin du badge (base Étape 5 ; écran complet Étape 7). */
    @Transactional
    public VendorResponse setVerified(UUID id, boolean verifie) {
        OnlineVendor vendor = getEntity(id);
        vendor.setVerifie(verifie);
        vendor.setVerificationDemandee(false);
        return mapper.toResponse(vendorRepository.save(vendor));
    }

    @Transactional(readOnly = true)
    public List<VendorResponse> topReliable() {
        return vendorRepository.findTopReliable(PageRequest.of(0, 10)).stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<VendorResponse> topWorst() {
        return vendorRepository.findTopWorst(PageRequest.of(0, 10)).stream().map(mapper::toResponse).toList();
    }

    private void requireOwnerOrAdmin(OnlineVendor vendor, String message) {
        var principal = SecurityUtils.requirePrincipal();
        boolean isAdmin = principal.role() == Role.ADMIN;
        boolean isOwner = vendor.getOwner() != null && vendor.getOwner().getId().equals(principal.userId());
        if (!isAdmin && !isOwner) {
            throw BusinessException.forbidden(message);
        }
    }

    private User loadCurrentUser() {
        var principal = SecurityUtils.requirePrincipal();
        return userRepository.findById(principal.userId())
                .orElseThrow(() -> BusinessException.unauthorized("Utilisateur introuvable"));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
