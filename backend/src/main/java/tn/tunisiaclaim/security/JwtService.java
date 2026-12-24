package tn.tunisiaclaim.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.user.Role;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Date;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class JwtService {

    private final JwtProperties props;
    private final SecretKey key;

    public JwtService(JwtProperties props) {
        this.props = props;
        String secret = props.secret();
        SecretKey k;
        try {
            k = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        } catch (RuntimeException ignored) {
            k = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        }
        // Keys.hmacShaKeyFor exige >= 256 bits : échoue tôt en dev si JWT_SECRET est trop court.
        this.key = k;
    }

    public String generateAccessToken(UUID userId, String email, Role role) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + props.accessTokenMinutes() * 60_000L);
        return Jwts.builder()
                .subject(email)
                .claim("uid", userId.toString())
                .claim("role", role.name())
                .issuedAt(now)
                .expiration(exp)
                .signWith(key)
                .compact();
    }

    public AuthPrincipal parse(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key).build()
                    .parseSignedClaims(token).getPayload();
            return new AuthPrincipal(
                    UUID.fromString(c.get("uid", String.class)),
                    c.getSubject(),
                    Role.valueOf(c.get("role", String.class)));
        } catch (RuntimeException e) {
            throw BusinessException.unauthorized("Token invalide ou expiré");
        }
    }

    /** Opaque random (stocké hashé en base) — pas un JWT : révocable proprement. */
    public String generateRefreshToken() {
        return UUID.randomUUID().toString() + "." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(UUID.randomUUID().toString().getBytes(StandardCharsets.UTF_8));
    }

    public static String hashRefreshToken(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }
}
