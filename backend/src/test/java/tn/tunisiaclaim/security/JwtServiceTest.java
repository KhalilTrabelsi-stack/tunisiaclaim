package tn.tunisiaclaim.security;

import org.junit.jupiter.api.Test;
import tn.tunisiaclaim.user.Role;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    private final JwtService jwt = new JwtService(
            new JwtProperties("test-secret-at-least-32-characters-long!!", 15, 7));

    @Test
    void generateAndParseAccessToken() {
        UUID userId = UUID.randomUUID();
        String token = jwt.generateAccessToken(userId, "a@b.tn", Role.VENDEUR);

        AuthPrincipal parsed = jwt.parse(token);

        assertEquals(userId, parsed.userId());
        assertEquals("a@b.tn", parsed.email());
        assertEquals(Role.VENDEUR, parsed.role());
    }

    @Test
    void invalidTokenThrows() {
        assertThrows(RuntimeException.class, () -> jwt.parse("pas-un-token"));
    }

    @Test
    void refreshTokenHashIsStableAndDifferentFromRaw() {
        String raw = jwt.generateRefreshToken();
        assertNotEquals(raw, JwtService.hashRefreshToken(raw));
        assertEquals(JwtService.hashRefreshToken(raw), JwtService.hashRefreshToken(raw));
        assertNotEquals(jwt.generateRefreshToken(), jwt.generateRefreshToken());
    }
}
