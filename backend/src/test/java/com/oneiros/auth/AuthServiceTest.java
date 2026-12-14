package com.oneiros.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.EmailAlreadyExistsException;
import com.oneiros.common.exception.InvalidCredentialsException;
import com.oneiros.security.JwtService;
import com.oneiros.user.User;
import com.oneiros.user.UserRepository;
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
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    void deveRegistrarUsuarioComSenhaCriptografadaERetornarToken() {
        RegisterRequest request = new RegisterRequest("  Mateus Silva  ", "  Mateus@Oneiros.dev ", "SenhaForte1", null);
        UUID userId = UUID.randomUUID();

        when(userRepository.existsByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(false);
        when(passwordEncoder.encode("SenhaForte1")).thenReturn("$2a$10$encodedHash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(userId);
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-value");
        when(jwtService.getExpirationSeconds()).thenReturn(86400L);

        AuthResponse response = authService.register(request);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User persisted = userCaptor.getValue();

        assertThat(persisted.getName()).isEqualTo("Mateus Silva");
        assertThat(persisted.getEmail()).isEqualTo("mateus@oneiros.dev");
        assertThat(persisted.getPasswordHash()).isEqualTo("$2a$10$encodedHash");
        assertThat(persisted.getPreferredLanguage()).isEqualTo("pt-BR");

        assertThat(response.token()).isEqualTo("jwt-token-value");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(86400L);
        assertThat(response.user().id()).isEqualTo(userId);
        assertThat(response.user().email()).isEqualTo("mateus@oneiros.dev");
        assertThat(response.user().preferredLanguage()).isEqualTo("pt-BR");
    }

    @Test
    void devePreservarIdiomaPreferidoInformadoNoRegistro() {
        RegisterRequest request = new RegisterRequest("Jane Doe", "jane@oneiros.dev", "StrongPass1", "en-US");

        when(userRepository.existsByEmailIgnoreCase("jane@oneiros.dev")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass1")).thenReturn("$2a$10$encodedHash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-en");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.register(request);

        assertThat(response.user().preferredLanguage()).isEqualTo("en-US");
    }

    @Test
    void deveLancarExcecaoQuandoEmailJaEstiverCadastrado() {
        RegisterRequest request = new RegisterRequest("Mateus", "MATEUS@oneiros.dev", "SenhaForte1", "pt-BR");

        when(userRepository.existsByEmailIgnoreCase("mateus@oneiros.dev")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(EmailAlreadyExistsException.class);

        verify(userRepository, never()).save(any(User.class));
        verify(jwtService, never()).generateToken(any(User.class));
    }

    @Test
    void deveAutenticarUsuarioComCredenciaisValidasERetornarToken() {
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
        when(jwtService.getExpirationSeconds()).thenReturn(86400L);

        AuthResponse response = authService.login(request);

        assertThat(response.token()).isEqualTo("valid-jwt");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(86400L);
        assertThat(response.user().id()).isEqualTo(userId);
        assertThat(response.user().name()).isEqualTo("Mateus");
    }

    @Test
    void deveLancarExcecaoQuandoUsuarioNaoExistirNoLogin() {
        LoginRequest request = new LoginRequest("inexistente@oneiros.dev", "SenhaForte1");

        when(userRepository.findByEmailIgnoreCase("inexistente@oneiros.dev")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);

        verify(passwordEncoder, never()).matches(any(), any());
        verify(jwtService, never()).generateToken(any());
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

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);

        verify(jwtService, never()).generateToken(any());
    }
}
