package com.oneiros.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.EmailAlreadyExistsException;
import com.oneiros.common.exception.InvalidCredentialsException;
import com.oneiros.common.exception.InvalidRefreshTokenException;
import com.oneiros.security.JwtService;
import com.oneiros.security.RefreshTokenProperties;
import com.oneiros.user.User;
import com.oneiros.user.UserRepository;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private RefreshTokenProperties refreshTokenProperties;

    @InjectMocks
    private AuthService authService;

    @Test
    void deveRegistrarUsuarioComSenhaCriptografadaESalvarApenasHashDoRefreshToken() {
        RegisterRequest request = new RegisterRequest(
                "  Mateus Silva  ",
                "  Mateus@Oneiros.dev ",
                "SenhaForte1",
                null,
                "Pixel 9 / Android"
        );
        UUID userId = UUID.randomUUID();

        when(userRepository.existsByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(false);
        when(passwordEncoder.encode("SenhaForte1")).thenReturn("$2a$10$encodedHash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(userId);
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-value");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);
        when(refreshTokenProperties.expirationSeconds()).thenReturn(2592000L);

        AuthResponse response = authService.register(request, "Fallback-UA");

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User persistedUser = userCaptor.getValue();

        assertThat(persistedUser.getName()).isEqualTo("Mateus Silva");
        assertThat(persistedUser.getEmail()).isEqualTo("mateus@oneiros.dev");
        assertThat(persistedUser.getPasswordHash()).isEqualTo("$2a$10$encodedHash");
        assertThat(persistedUser.getPreferredLanguage()).isEqualTo("pt-BR");

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());
        RefreshToken persistedToken = tokenCaptor.getValue();

        assertThat(response.token()).isEqualTo("jwt-token-value");
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(900L);
        assertThat(response.refreshExpiresIn()).isEqualTo(2592000L);
        assertThat(response.user().id()).isEqualTo(userId);
        assertThat(response.user().email()).isEqualTo("mateus@oneiros.dev");
        assertThat(response.user().preferredLanguage()).isEqualTo("pt-BR");

        assertThat(persistedToken.getUserId()).isEqualTo(userId);
        assertThat(persistedToken.getDeviceInfo()).isEqualTo("Pixel 9 / Android");
        assertThat(persistedToken.getTokenHash()).isNotEqualTo(response.refreshToken());
        assertThat(persistedToken.getTokenHash()).hasSize(64);
        assertThat(persistedToken.getTokenHash()).isEqualTo(RefreshTokenHasher.sha256Hex(response.refreshToken()));
        assertThat(persistedToken.getRevokedAt()).isNull();
        assertThat(persistedToken.isExpired()).isFalse();
    }

    @Test
    void devePreservarIdiomaPreferidoEUsarUserAgentComoFallbackDeDispositivo() {
        RegisterRequest request = new RegisterRequest("Jane Doe", "jane@oneiros.dev", "StrongPass1", "en-US");
        String longUserAgent = "Mozilla/5.0 " + "A".repeat(250);

        when(userRepository.existsByEmailIgnoreCase("jane@oneiros.dev")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass1")).thenReturn("$2a$10$encodedHash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-en");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);
        when(refreshTokenProperties.expirationSeconds()).thenReturn(2592000L);

        AuthResponse response = authService.register(request, longUserAgent);

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());

        assertThat(response.user().preferredLanguage()).isEqualTo("en-US");
        assertThat(tokenCaptor.getValue().getDeviceInfo()).hasSize(200);
    }

    @Test
    void deveLancarExcecaoQuandoEmailJaEstiverCadastrado() {
        RegisterRequest request = new RegisterRequest("Mateus", "MATEUS@oneiros.dev", "SenhaForte1", "pt-BR");

        when(userRepository.existsByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request, null))
                .isInstanceOf(EmailAlreadyExistsException.class);

        verify(userRepository, never()).save(any(User.class));
        verify(jwtService, never()).generateToken(any(User.class));
        verify(refreshTokenRepository, never()).save(any(RefreshToken.class));
    }

    @Test
    void deveAutenticarUsuarioComCredenciaisValidasEEmitirRefreshTokenHasheado() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hashed")
                .preferredLanguage("pt-BR")
                .build();

        LoginRequest request = new LoginRequest("  MATEUS@Oneiros.dev ", "SenhaForte1");

        when(userRepository.findByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("SenhaForte1", "$2a$10$hashed")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("valid-jwt");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);
        when(refreshTokenProperties.expirationSeconds()).thenReturn(2592000L);

        AuthResponse response = authService.login(request, "Chrome Desktop");

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());
        RefreshToken persistedToken = tokenCaptor.getValue();

        assertThat(response.token()).isEqualTo("valid-jwt");
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(900L);
        assertThat(response.refreshExpiresIn()).isEqualTo(2592000L);
        assertThat(response.user().id()).isEqualTo(userId);
        assertThat(response.user().name()).isEqualTo("Mateus");

        assertThat(persistedToken.getTokenHash()).isEqualTo(RefreshTokenHasher.sha256Hex(response.refreshToken()));
        assertThat(persistedToken.getTokenHash()).isNotEqualTo(response.refreshToken());
        assertThat(persistedToken.getDeviceInfo()).isEqualTo("Chrome Desktop");
    }

    @Test
    void deveLancarExcecaoQuandoUsuarioNaoExistirNoLogin() {
        LoginRequest request = new LoginRequest("inexistente@oneiros.dev", "SenhaForte1");

        when(userRepository.findByEmailIgnoreCase("inexistente@oneiros.dev")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request, null))
                .isInstanceOf(InvalidCredentialsException.class);

        verify(passwordEncoder, never()).matches(any(), any());
        verify(jwtService, never()).generateToken(any());
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void deveLancarExcecaoQuandoSenhaEstiverIncorretaNoLogin() {
        User user = User.builder()
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hashed")
                .preferredLanguage("pt-BR")
                .build();
        LoginRequest request = new LoginRequest("mateus@oneiros.dev", "SenhaErrada1");

        when(userRepository.findByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("SenhaErrada1", "$2a$10$hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(request, null))
                .isInstanceOf(InvalidCredentialsException.class);

        verify(jwtService, never()).generateToken(any());
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void deveRenovarSessaoComRotacaoRevogandoTokenAntigoEEmitindoNovoPar() {
        UUID userId = UUID.randomUUID();
        UUID oldTokenId = UUID.randomUUID();
        String rawOldToken = RefreshTokenHasher.generateRawToken();
        String oldHash = RefreshTokenHasher.sha256Hex(rawOldToken);

        RefreshToken storedToken = RefreshToken.builder()
                .id(oldTokenId)
                .userId(userId)
                .tokenHash(oldHash)
                .deviceInfo("Oneiros iOS")
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusDays(7))
                .createdAt(OffsetDateTime.now(ZoneOffset.UTC).minusDays(1))
                .build();

        User user = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hashed")
                .preferredLanguage("pt-BR")
                .build();

        when(refreshTokenRepository.findByTokenHash(oldHash)).thenReturn(Optional.of(storedToken));
        when(refreshTokenRepository.revokeById(eq(oldTokenId), any(OffsetDateTime.class))).thenReturn(1);
        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("rotated-jwt");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);
        when(refreshTokenProperties.expirationSeconds()).thenReturn(2592000L);

        AuthResponse response = authService.refresh(rawOldToken, null, null);

        verify(refreshTokenRepository).revokeById(eq(oldTokenId), any(OffsetDateTime.class));
        verify(refreshTokenRepository, never()).revokeAllActiveByUserId(any(), any());

        ArgumentCaptor<RefreshToken> newTokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(newTokenCaptor.capture());
        RefreshToken rotatedToken = newTokenCaptor.getValue();

        assertThat(response.token()).isEqualTo("rotated-jwt");
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.refreshToken()).isNotEqualTo(rawOldToken);
        assertThat(rotatedToken.getTokenHash()).isEqualTo(RefreshTokenHasher.sha256Hex(response.refreshToken()));
        assertThat(rotatedToken.getTokenHash()).isNotEqualTo(oldHash);
        assertThat(rotatedToken.getDeviceInfo()).isEqualTo("Oneiros iOS");
    }

    @Test
    void deveFalharAoRenovarComTokenInexistenteOuEmBranco() {
        String rawMissing = "nonexistent-refresh-token";
        String missingHash = RefreshTokenHasher.sha256Hex(rawMissing);

        when(refreshTokenRepository.findByTokenHash(missingHash)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.refresh(null, null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.invalidRefreshToken");

        assertThatThrownBy(() -> authService.refresh("   ", null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.invalidRefreshToken");

        assertThatThrownBy(() -> authService.refresh(rawMissing, null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.invalidRefreshToken");

        verify(refreshTokenRepository, never()).revokeAllActiveByUserId(any(), any());
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void deveFalharAoRenovarComTokenExpirado() {
        String rawExpired = RefreshTokenHasher.generateRawToken();
        String expiredHash = RefreshTokenHasher.sha256Hex(rawExpired);

        RefreshToken expiredToken = RefreshToken.builder()
                .id(UUID.randomUUID())
                .userId(UUID.randomUUID())
                .tokenHash(expiredHash)
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(5))
                .createdAt(OffsetDateTime.now(ZoneOffset.UTC).minusDays(31))
                .build();

        when(refreshTokenRepository.findByTokenHash(expiredHash)).thenReturn(Optional.of(expiredToken));

        assertThatThrownBy(() -> authService.refresh(rawExpired, null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.invalidRefreshToken");

        verify(refreshTokenRepository, never()).revokeById(any(), any());
        verify(refreshTokenRepository, never()).revokeAllActiveByUserId(any(), any());
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void deveRevogarTodasAsSessoesDoUsuarioAoDetectarReutilizacaoDeTokenRevogado() {
        UUID userId = UUID.randomUUID();
        String rawReused = RefreshTokenHasher.generateRawToken();
        String reusedHash = RefreshTokenHasher.sha256Hex(rawReused);

        RefreshToken revokedToken = RefreshToken.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .tokenHash(reusedHash)
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusDays(10))
                .revokedAt(OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(2))
                .createdAt(OffsetDateTime.now(ZoneOffset.UTC).minusDays(1))
                .build();

        when(refreshTokenRepository.findByTokenHash(reusedHash)).thenReturn(Optional.of(revokedToken));

        assertThatThrownBy(() -> authService.refresh(rawReused, null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.refreshTokenReused");

        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(userId), any(OffsetDateTime.class));
        verify(refreshTokenRepository, never()).save(any());
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void deveRevogarTodasAsSessoesDoUsuarioQuandoRevogacaoAtomicaIndicarConcorrencia() {
        UUID userId = UUID.randomUUID();
        UUID tokenId = UUID.randomUUID();
        String rawToken = RefreshTokenHasher.generateRawToken();
        String tokenHash = RefreshTokenHasher.sha256Hex(rawToken);

        RefreshToken activeToken = RefreshToken.builder()
                .id(tokenId)
                .userId(userId)
                .tokenHash(tokenHash)
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusDays(5))
                .createdAt(OffsetDateTime.now(ZoneOffset.UTC).minusHours(1))
                .build();

        when(refreshTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(activeToken));
        when(refreshTokenRepository.revokeById(eq(tokenId), any(OffsetDateTime.class))).thenReturn(0);

        assertThatThrownBy(() -> authService.refresh(rawToken, null, null))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessage("auth.error.refreshTokenReused");

        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(userId), any(OffsetDateTime.class));
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void deveRevogarTokenIndividualNoLogoutEIgnorarTokenVazio() {
        String rawToken = RefreshTokenHasher.generateRawToken();
        String expectedHash = RefreshTokenHasher.sha256Hex(rawToken);

        authService.logout(rawToken);
        verify(refreshTokenRepository).revokeByTokenHash(eq(expectedHash), any(OffsetDateTime.class));

        authService.logout(null);
        authService.logout("   ");
        verify(refreshTokenRepository).revokeByTokenHash(any(), any());
    }

    @Test
    void deveRevogarTodasAsSessoesNoLogoutAll() {
        UUID userId = UUID.randomUUID();

        authService.logoutAll(userId);

        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(userId), any(OffsetDateTime.class));
    }

    @Test
    void deveValidarMetodosDeDominioDaEntidadeRefreshToken() {
        RefreshToken activeToken = RefreshToken.builder()
                .id(UUID.randomUUID())
                .userId(UUID.randomUUID())
                .tokenHash("hash")
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusHours(1))
                .build();

        assertThat(activeToken.isExpired()).isFalse();
        assertThat(activeToken.isRevoked()).isFalse();

        activeToken.revoke();
        assertThat(activeToken.isRevoked()).isTrue();
        assertThat(activeToken.getRevokedAt()).isNotNull();

        RefreshToken expiredToken = RefreshToken.builder()
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).minusSeconds(1))
                .build();

        assertThat(expiredToken.isExpired()).isTrue();
    }
}
