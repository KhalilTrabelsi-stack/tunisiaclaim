package tn.tunisiaclaim.user.dto;

/** Access token court (15 min) renvoyé en JSON ; refresh token en cookie httpOnly (voir AuthController). */
public record AuthResponse(String accessToken, UserResponse user) {
}
