package tn.tunisiaclaim.user;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.security.JwtProperties;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.dto.AuthResponse;
import tn.tunisiaclaim.user.dto.LoginRequest;
import tn.tunisiaclaim.user.dto.RegisterRequest;
import tn.tunisiaclaim.user.dto.UserResponse;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "Inscription, connexion, refresh token (cookie httpOnly)")
public class AuthController {

    public static final String REFRESH_COOKIE = "tc_refresh";

    private final AuthService authService;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final JwtProperties jwtProps;

    @Value("${tunisiaclaim.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${tunisiaclaim.cookie.same-site:Lax}")
    private String cookieSameSite;

    public AuthController(AuthService authService, UserRepository userRepository,
                          UserMapper userMapper, JwtProperties jwtProps) {
        this.authService = authService;
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.jwtProps = jwtProps;
    }

    @PostMapping("/register")
    @Operation(summary = "Créer un compte gratuit (CLIENT ou VENDEUR)")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req,
                                                 HttpServletResponse response) {
        var tokens = authService.register(req);
        setRefreshCookie(response, tokens.refreshTokenRaw());
        return ResponseEntity.ok(authService.toAuthResponse(tokens));
    }

    @PostMapping("/login")
    @Operation(summary = "Se connecter")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req,
                                              HttpServletResponse response) {
        var tokens = authService.login(req);
        setRefreshCookie(response, tokens.refreshTokenRaw());
        return ResponseEntity.ok(authService.toAuthResponse(tokens));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renouveler l'access token (lit le cookie httpOnly)")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(value = REFRESH_COOKIE, required = false) String refresh,
            HttpServletResponse response) {
        var tokens = authService.refresh(refresh);
        setRefreshCookie(response, tokens.refreshTokenRaw());
        return ResponseEntity.ok(authService.toAuthResponse(tokens));
    }

    @PostMapping("/logout")
    @Operation(summary = "Se déconnecter (révoque le refresh token)")
    public ResponseEntity<Void> logout(
            @CookieValue(value = REFRESH_COOKIE, required = false) String refresh,
            HttpServletResponse response) {
        authService.logout(refresh);
        clearRefreshCookie(response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    @Operation(summary = "Utilisateur courant")
    public UserResponse me() {
        var principal = SecurityUtils.requirePrincipal();
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> BusinessException.unauthorized("Utilisateur introuvable"));
        return userMapper.toResponse(user);
    }

    private void setRefreshCookie(HttpServletResponse response, String raw) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, raw)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .sameSite(cookieSameSite)
                .maxAge(java.time.Duration.ofDays(jwtProps.refreshTokenDays()))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true).secure(cookieSecure).path("/")
                .sameSite(cookieSameSite).maxAge(0).build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
