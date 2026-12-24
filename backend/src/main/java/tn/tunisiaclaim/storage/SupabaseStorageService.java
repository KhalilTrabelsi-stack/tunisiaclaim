package tn.tunisiaclaim.storage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;
import tn.tunisiaclaim.common.error.BusinessException;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Stockage photos preuves sur Supabase Storage (API REST), actif quand
 * `tunisiaclaim.storage.provider=supabase`. Le bucket doit être PUBLIC
 * (les URLs publiques sont servies sans authentification).
 * Authentification backend : clé `service_role` (contourne la RLS) — serveur uniquement.
 */
@Service
@ConditionalOnProperty(name = "tunisiaclaim.storage.provider", havingValue = "supabase")
public class SupabaseStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private final SupabaseProperties props;
    private final RestClient client;
    private volatile boolean bucketReady = false;

    public SupabaseStorageService(SupabaseProperties props) {
        this.props = props;
        String base = trimTrailingSlash(props.url()) + "/storage/v1";
        this.client = RestClient.create(base);
    }

    @Override
    public void validateImage(MultipartFile file) {
        StorageFiles.validateImage(file);
    }

    @Override
    public String uploadComplaintPhoto(String complaintId, MultipartFile file) {
        validateImage(file);
        try {
            ensurePublicBucket();
            String ext = StorageFiles.extensionOf(file.getOriginalFilename(), file.getContentType());
            String objectKey = "complaints/" + complaintId + "/" + UUID.randomUUID() + ext;
            String filename = file.getOriginalFilename() == null ? "photo" + ext : file.getOriginalFilename();
            ByteArrayResource resource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return filename;
                }
            };
            client.post()
                    .uri("/object/" + props.bucket() + "/" + objectKey)
                    .headers(this::authHeaders)
                    .contentType(MediaType.parseMediaType(file.getContentType()))
                    .header("x-upsert", "true")
                    .body(resource)
                    .retrieve()
                    .toBodilessEntity();
            return publicBase() + "/" + props.bucket() + "/" + objectKey;
        } catch (BusinessException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            log.error("Échec upload Supabase Storage", e);
            throw BusinessException.badRequest("Échec de l'envoi de la photo, réessaie");
        }
    }

    @Override
    public void deleteByUrl(String publicUrl) {
        try {
            String prefix = publicBase() + "/" + props.bucket() + "/";
            if (publicUrl == null || !publicUrl.startsWith(prefix)) return;
            String objectKey = publicUrl.substring(prefix.length());
            client.method(HttpMethod.DELETE)
                    .uri("/object/" + props.bucket())
                    .headers(this::authHeaders)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("prefixes", List.of(objectKey)))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException e) {
            log.warn("Suppression Supabase Storage ignorée pour {}", publicUrl, e);
        }
    }

    private void ensurePublicBucket() {
        if (bucketReady) return;
        try {
            client.get().uri("/bucket/" + props.bucket()).headers(this::authHeaders).retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.NotFound notFound) {
            try {
                client.post()
                        .uri("/bucket")
                        .headers(this::authHeaders)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("id", props.bucket(), "name", props.bucket(), "public", true))
                        .retrieve()
                        .toBodilessEntity();
                log.info("Bucket Supabase créé (public) : {}", props.bucket());
            } catch (RuntimeException e) {
                // Le bucket peut être créé manuellement dans le dashboard Supabase (voir docs/11).
                log.warn("Création bucket Supabase impossible (déjà présent ?) : {}", e.getMessage());
            }
        }
        bucketReady = true;
    }

    private void authHeaders(HttpHeaders headers) {
        headers.setBearerAuth(props.serviceKey());
        headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
        // Supabase accepte aussi la clé via l'en-tête apikey (même valeur service_role côté serveur).
        headers.set("apikey", props.serviceKey());
    }

    private String publicBase() {
        if (props.publicUrl() != null && !props.publicUrl().isBlank()) {
            return trimTrailingSlash(props.publicUrl());
        }
        return trimTrailingSlash(props.url()) + "/storage/v1/object/public";
    }

    private static String trimTrailingSlash(String value) {
        if (value == null) return "";
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
