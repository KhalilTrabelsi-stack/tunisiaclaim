package tn.tunisiaclaim.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tn.tunisiaclaim.admin.dto.BanUserRequest;
import tn.tunisiaclaim.common.error.BusinessException;
import tn.tunisiaclaim.common.error.ResourceNotFoundException;
import tn.tunisiaclaim.security.SecurityUtils;
import tn.tunisiaclaim.user.RefreshTokenRepository;
import tn.tunisiaclaim.user.UserMapper;
import tn.tunisiaclaim.user.UserRepository;
import tn.tunisiaclaim.user.dto.UserResponse;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/users")
@Tag(name = "Admin — utilisateurs")
public class AdminUsersController {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserMapper userMapper;

    public AdminUsersController(UserRepository userRepository,
                                RefreshTokenRepository refreshTokenRepository,
                                UserMapper userMapper) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.userMapper = userMapper;
    }

    @GetMapping
    public Page<UserResponse> list(@PageableDefault(size = 50) Pageable pageable) {
        return userRepository.findAll(pageable).map(userMapper::toResponse);
    }

    @PatchMapping("/{id}/ban")
    @Transactional
    @Operation(summary = "Bannir / débannir (révoque les refresh tokens si banni)")
    public UserResponse ban(@PathVariable UUID id, @RequestBody BanUserRequest req) {
        var principal = SecurityUtils.requirePrincipal();
        if (principal.userId().equals(id)) {
            throw BusinessException.badRequest("Tu ne peux pas te bannir toi-même");
        }
        var user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id));
        user.setBanni(req.banni());
        var saved = userRepository.save(user);
        if (req.banni()) {
            refreshTokenRepository.revokeAllByUser(saved);
        }
        return userMapper.toResponse(saved);
    }
}
