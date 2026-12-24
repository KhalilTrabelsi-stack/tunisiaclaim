package tn.tunisiaclaim.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "tunisiaclaim.storage.minio")
public record MinioProperties(String endpoint, String accessKey, String secretKey, String bucket, String publicUrl) {
}
