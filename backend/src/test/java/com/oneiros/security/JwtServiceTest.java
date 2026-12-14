package com.oneiros.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.oneiros.user.User;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String TEST_SECRET = "oneiros-test-secret-key-with-more-than-32-bytes-length";

    @Test
    void deveGerarEValidarTokenComDadosDoUsuario() {
        JwtService jwtService = new JwtService(new JwtProperties(TEST_SECRET, 3600));
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hash")
                .preferredLanguage("pt-BR")
                .build();

        String token = jwtService.generateToken(user);
        Optional<AuthenticatedUser> extracted = jwtService.extractUser(token);

        assertThat(extracted).isPresent();
        assertThat(extracted.get().id()).isEqualTo(userId);
        assertThat(extracted.get().email()).isEqualTo("mateus@oneiros.dev");
        assertThat(extracted.get().name()).isEqualTo("Mateus");
        assertThat(extracted.get().preferredLanguage()).isEqualTo("pt-BR");
    }

    @Test
    void deveRejeitarTokenAssinadoComOutroSegredo() {
        JwtService signerService = new JwtService(new JwtProperties(TEST_SECRET, 3600));
        JwtService verifierService = new JwtService(new JwtProperties("another-secret-key-with-at-least-32-bytes-1234", 3600));

        User user = User.builder()
                .id(UUID.randomUUID())
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hash")
                .preferredLanguage("pt-BR")
                .build();

        String token = signerService.generateToken(user);

        assertThat(verifierService.extractUser(token)).isEmpty();
    }

    @Test
    void deveRejeitarTokenExpirado() {
        JwtService expiredJwtService = new JwtService(new JwtProperties(TEST_SECRET, -10));
        User user = User.builder()
                .id(UUID.randomUUID())
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hash")
                .preferredLanguage("pt-BR")
                .build();

        String token = expiredJwtService.generateToken(user);

        assertThat(expiredJwtService.extractUser(token)).isEmpty();
    }

    @Test
    void deveRejeitarTokenMalformado() {
        JwtService jwtService = new JwtService(new JwtProperties(TEST_SECRET, 3600));

        assertThat(jwtService.extractUser("not.a.valid.jwt")).isEmpty();
    }

    @Test
    void deveRejeitarSegredoMenorQue32Bytes() {
        assertThatThrownBy(() -> new JwtService(new JwtProperties("short-secret", 3600)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
