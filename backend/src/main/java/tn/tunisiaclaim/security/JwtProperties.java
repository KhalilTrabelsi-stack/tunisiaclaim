package tn.tunisiaclaim.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "tunisiaclaim.jwt")
public record JwtProperties(String secret, long accessTokenMinutes, long refreshTokenDays) {
}
