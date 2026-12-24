package tn.tunisiaclaim.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Supabase Storage (cloud) : `url` = https://<project-ref>.supabase.co,
 * `serviceKey` = clé `service_role` du projet (SECRÈTE — serveur uniquement, jamais exposée au front).
 */
@ConfigurationProperties(prefix = "tunisiaclaim.storage.supabase")
public record SupabaseProperties(String url, String serviceKey, String bucket, String publicUrl) {
}
