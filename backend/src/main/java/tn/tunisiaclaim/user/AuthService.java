package tn.tunisiaclaim.user;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.security.JwtProperties;
import tn.tunisiaclaim.security.JwtService;
import tn.tunisiaclaim.user.dto.AuthResponse;
import tn.tunisiaclaim.user.dto.LoginRequest;
import tn.tunisiaclaim.user.dto.RegisterRequest;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AuthService {

    /** Refresh brut + access token : le contrôleur pose le refresh en cookie httpOnly. */
    public record IssuedTokens(String accessToken, String refreshTokenRaw, User user) {
    }

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProps;
    private final UserMapper userMapper;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       JwtProperties jwtProps,
                       UserMapper userMapper) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtProps = jwtProps;
        this.userMapper = userMapper;
    }

    @Transactional
    public IssuedTokens register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw BusinessException.badRequest("Un compte existe déjà avec cet e-mail");
        }
        Role role = req.role() == Role.VENDEUR ? Role.VENDEUR : Role.CLIENT;

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setNom(req.nom().trim());
        user.setPrenom(req.prenom().trim());
        user.setVille(req.ville());
        user.setRole(role);
        user = userRepository.save(user);
        return issue(user);
    }

    @Transactional
    public IssuedTokens login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim().toLowerCase())
                .orElseThrow(() -> BusinessException.unauthorized("E-mail ou mot de passe incorrect"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw BusinessException.unauthorized("E-mail ou mot de passe incorrect");
        }
        if (user.isBanni()) {
            throw BusinessException.forbidden("Compte banni. Contacte l'administration.");
        }
        return issue(user);
    }

    @Transactional
    public IssuedTokens refresh(String refreshRaw) {
        if (refreshRaw == null || refreshRaw.isBlank()) {
            throw BusinessException.unauthorized("Refresh token manquant");
        }
        String hash = JwtService.hashRefreshToken(refreshRaw);
        RefreshToken stored = refreshTokenRepository.findByTokenHashAndRevokedFalse(hash)
                .orElseThrow(() -> BusinessException.unauthorized("Session expirée, reconnecte-toi"));
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevoked(true);
            throw BusinessException.unauthorized("Session expirée, reconnecte-toi");
        }
        if (stored.getUser().isBanni()) {
            throw BusinessException.forbidden("Compte banni");
        }
        stored.setRevoked(true); // rotation : l'ancien refresh est invalidé
        return issue(stored.getUser());
    }

    @Transactional
    public void logout(String refreshRaw) {
        if (refreshRaw == null || refreshRaw.isBlank()) return;
        refreshTokenRepository.findByTokenHashAndRevokedFalse(JwtService.hashRefreshToken(refreshRaw))
                .ifPresent(t -> t.setRevoked(true));
    }

    public AuthResponse toAuthResponse(IssuedTokens tokens) {
        return new AuthResponse(tokens.accessToken(), userMapper.toResponse(tokens.user()));
    }

    private IssuedTokens issue(User user) {
        String access = jwtService.generateAccessToken(user.getId(), user.getEmail(), user.getRole());
        String refreshRaw = jwtService.generateRefreshToken();
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(JwtService.hashRefreshToken(refreshRaw));
        rt.setExpiresAt(Instant.now().plus(jwtProps.refreshTokenDays(), ChronoUnit.DAYS));
        refreshTokenRepository.save(rt);
        return new IssuedTokens(access, refreshRaw, user);
    }
}
