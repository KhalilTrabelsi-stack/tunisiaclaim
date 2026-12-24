package tn.tunisiaclaim.storage;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.SetBucketPolicyArgs;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.tunisiaclaim.common.error.BusinessException;

import java.io.InputStream;
import java.util.UUID;

/** Stockage local MinIO — actif sauf si `tunisiaclaim.storage.provider=supabase` (cloud). */
@Service
@ConditionalOnProperty(name = "tunisiaclaim.storage.provider", havingValue = "minio", matchIfMissing = true)
public class MinioStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(MinioStorageService.class);

    private final MinioClient client;
    private final MinioProperties props;
    private volatile boolean bucketReady = false;

    public MinioStorageService(MinioProperties props) {
        this.props = props;
        this.client = MinioClient.builder()
                .endpoint(props.endpoint())
                .credentials(props.accessKey(), props.secretKey())
                .build();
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
            String ext = extensionOf(file.getOriginalFilename(), file.getContentType());
            String objectKey = "complaints/" + complaintId + "/" + UUID.randomUUID() + ext;
            try (InputStream in = file.getInputStream()) {
                client.putObject(PutObjectArgs.builder()
                        .bucket(props.bucket())
                        .object(objectKey)
                        .stream(in, file.getSize(), -1)
                        .contentType(file.getContentType())
                        .build());
            }
            return publicBase() + "/" + objectKey;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Échec upload MinIO", e);
            throw BusinessException.badRequest("Échec de l'envoi de la photo, réessaie");
        }
    }

    @Override
    public void deleteByUrl(String publicUrl) {
        try {
            String base = publicBase() + "/";
            if (publicUrl == null || !publicUrl.startsWith(base)) return;
            String objectKey = publicUrl.substring(base.length());
            client.removeObject(RemoveObjectArgs.builder().bucket(props.bucket()).object(objectKey).build());
        } catch (Exception e) {
            log.warn("Suppression MinIO ignorée pour {}", publicUrl, e);
        }
    }

    private void ensurePublicBucket() throws Exception {
        if (bucketReady) return;
        boolean exists = client.bucketExists(BucketExistsArgs.builder().bucket(props.bucket()).build());
        if (!exists) {
            client.makeBucket(MakeBucketArgs.builder().bucket(props.bucket()).build());
        }
        // Lecture publique : toutes les preuves publiées sont visibles sans compte.
        String policy = """
                {"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},
                 "Action":["s3:GetObject"],"Resource":["arn:aws:s3:::%s/*"]}]}
                """.formatted(props.bucket());
        client.setBucketPolicy(SetBucketPolicyArgs.builder().bucket(props.bucket()).config(policy).build());
        bucketReady = true;
    }

    private String publicBase() {
        String url = props.publicUrl();
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private String extensionOf(String filename, String contentType) {
        if (filename != null && filename.contains(".")) {
            String ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
            if (ext.matches("\\.(jpg|jpeg|png|webp)")) return ext;
        }
        return switch (contentType == null ? "" : contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
