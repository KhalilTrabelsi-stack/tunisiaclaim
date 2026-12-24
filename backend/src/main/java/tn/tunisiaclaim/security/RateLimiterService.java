package tn.tunisiaclaim.security;

import io.github.bucket4j.Bucket;
import org.springframework.stereotype.Service;
import tn.tunisiaclaim.common.error.BusinessException;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Rate limiting en mémoire (Bucket4j) — MVP mono-instance.
 * En multi-instance, brancher un store Redis (bucket4j-redis) sans changer cette API.
 */
@Service
public class RateLimiterService {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    /** @param key clé par action+utilisateur/IP, ex. "complaint-create:&lt;uuid&gt;" */
    public void check(String key, int capacity, Duration perDuration) {
        Bucket bucket = buckets.computeIfAbsent(key, k -> Bucket.builder()
                .addLimit(io.github.bucket4j.Bandwidth.classic(capacity,
                        io.github.bucket4j.Refill.intervally(capacity, perDuration)))
                .build());
        if (!bucket.tryConsume(1)) {
            throw BusinessException.tooManyRequests("Trop de requêtes. Réessaie dans quelques instants.");
        }
    }
}
