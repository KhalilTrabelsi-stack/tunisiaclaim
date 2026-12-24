package tn.tunisiaclaim.vendor;

import org.junit.jupiter.api.Test;
import tn.tunisiaclaim.vendor.dto.CreateVendorRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;

class VendorMapperTest {

    private final VendorMapper mapper = new VendorMapperImpl();

    @Test
    void mapsRequestToEntityWithSafeDefaults() {
        OnlineVendor entity = mapper.toEntity(new CreateVendorRequest(
                "Boutique Démo", VendorPlateforme.TIKTOK,
                "https://www.tiktok.com/@boutique.demo", "desc", "Sousse", null));

        assertNull(entity.getId());
        assertEquals("Boutique Démo", entity.getNom());
        assertEquals(VendorPlateforme.TIKTOK, entity.getPlateforme());
        assertEquals("Sousse", entity.getVille());
        assertFalse(entity.isVerifie());
        assertFalse(entity.isVerificationDemandee());
        assertNull(entity.getOwner());
    }

    @Test
    void mapsEntityToResponseIncludingOwnerId() {
        OnlineVendor entity = mapper.toEntity(new CreateVendorRequest(
                "Boutique Démo", VendorPlateforme.WHATSAPP, null, null, null, null));
        entity.setVerifie(true);

        var response = mapper.toResponse(entity);

        assertEquals("Boutique Démo", response.nom());
        assertEquals(VendorPlateforme.WHATSAPP, response.plateforme());
        assertNull(response.ownerId());
    }
}
