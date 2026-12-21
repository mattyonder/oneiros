package com.oneiros.auth;

import com.oneiros.common.exception.EmailAlreadyExistsException;
import com.oneiros.common.exception.InvalidCredentialsException;
import com.oneiros.common.exception.InvalidRefreshTokenException;
import com.oneiros.security.JwtService;
import com.oneiros.security.RefreshTokenProperties;
import com.oneiros.user.User;
import com.oneiros.user.UserRepository;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String TOKEN_TYPE = "Bearer";
    private static final String DEFAULT_LANGUAGE = "pt-BR";
    private static final int MAX_DEVICE_INFO_LENGTH = 200;

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenProperties refreshTokenProperties;

    @Transactional
    public AuthResponse register(RegisterRequest request, String fallbackDeviceInfo) {
        String normalizedEmail = normalizeEmail(request.email());

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new EmailAlreadyExistsException();
        }

        String preferredLanguage = request.preferredLanguage() != null && !request.preferredLanguage().isBlank()
                ? request.preferredLanguage()
                : DEFAULT_LANGUAGE;

        User user = User.builder()
                .name(request.name().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .preferredLanguage(preferredLanguage)
                .build();

        User savedUser = userRepository.save(user);
        String deviceInfo = resolveDeviceInfo(request.deviceInfo(), fallbackDeviceInfo);

        return issueSession(savedUser, deviceInfo);
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String fallbackDeviceInfo) {
        String normalizedEmail = normalizeEmail(request.email());

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        String deviceInfo = resolveDeviceInfo(request.deviceInfo(), fallbackDeviceInfo);

        return issueSession(user, deviceInfo);
    }

    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public AuthResponse refresh(String rawRefreshToken, String requestDeviceInfo, String fallbackDeviceInfo) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidRefreshTokenException();
        }

        String tokenHash = RefreshTokenHasher.sha256Hex(rawRefreshToken.trim());
        RefreshToken storedToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(InvalidRefreshTokenException::new);

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        if (storedToken.isRevoked()) {
            refreshTokenRepository.revokeAllActiveByUserId(storedToken.getUserId(), now);
            throw new InvalidRefreshTokenException("auth.error.refreshTokenReused");
        }

        if (storedToken.isExpired(now)) {
            throw new InvalidRefreshTokenException();
        }

        int updatedRows = refreshTokenRepository.revokeById(storedToken.getId(), now);
        if (updatedRows == 0) {
            refreshTokenRepository.revokeAllActiveByUserId(storedToken.getUserId(), now);
            throw new InvalidRefreshTokenException("auth.error.refreshTokenReused");
        }

        User user = userRepository.findProfileById(storedToken.getUserId())
                .orElseThrow(InvalidRefreshTokenException::new);

        String resolvedDeviceInfo = resolveDeviceInfo(requestDeviceInfo, fallbackDeviceInfo);
        String deviceInfo = resolvedDeviceInfo != null ? resolvedDeviceInfo : storedToken.getDeviceInfo();

        return issueSession(user, deviceInfo);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }

        String tokenHash = RefreshTokenHasher.sha256Hex(rawRefreshToken.trim());
        refreshTokenRepository.revokeByTokenHash(tokenHash, OffsetDateTime.now(ZoneOffset.UTC));
    }

    @Transactional
    public void logoutAll(UUID userId) {
        refreshTokenRepository.revokeAllActiveByUserId(userId, OffsetDateTime.now(ZoneOffset.UTC));
    }

    private AuthResponse issueSession(User user, String deviceInfo) {
        String accessToken = jwtService.generateToken(user);
        String rawRefreshToken = RefreshTokenHasher.generateRawToken();
        String refreshTokenHash = RefreshTokenHasher.sha256Hex(rawRefreshToken);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        RefreshToken refreshToken = RefreshToken.builder()
                .userId(user.getId())
                .tokenHash(refreshTokenHash)
                .deviceInfo(deviceInfo)
                .expiresAt(now.plusSeconds(refreshTokenProperties.expirationSeconds()))
                .createdAt(now)
                .build();

        refreshTokenRepository.save(refreshToken);

        return new AuthResponse(
                accessToken,
                rawRefreshToken,
                TOKEN_TYPE,
                jwtService.getExpirationSeconds(),
                refreshTokenProperties.expirationSeconds(),
                AuthUserResponse.from(user)
        );
    }

    private String resolveDeviceInfo(String requestDeviceInfo, String fallbackDeviceInfo) {
        String candidate = requestDeviceInfo != null && !requestDeviceInfo.isBlank()
                ? requestDeviceInfo
                : fallbackDeviceInfo;
        if (candidate == null || candidate.isBlank()) {
            return null;
        }
        String trimmed = candidate.trim();
        return trimmed.length() > MAX_DEVICE_INFO_LENGTH
                ? trimmed.substring(0, MAX_DEVICE_INFO_LENGTH)
                : trimmed;
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
