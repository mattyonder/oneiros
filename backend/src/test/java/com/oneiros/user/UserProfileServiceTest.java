package com.oneiros.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.UserNotFoundException;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserProfileServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserProfileService userProfileService;

    @Test
    void deveRetornarPerfilDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        User user = User.builder()
                .id(userId)
                .name("Mateus Santos")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$hash")
                .preferredLanguage("pt-BR")
                .createdAt(now)
                .updatedAt(now)
                .build();

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));

        UserProfileResponse response = userProfileService.getProfile(userId);

        assertThat(response.id()).isEqualTo(userId);
        assertThat(response.name()).isEqualTo("Mateus Santos");
        assertThat(response.email()).isEqualTo("mateus@oneiros.dev");
        assertThat(response.preferredLanguage()).isEqualTo("pt-BR");
        assertThat(response.preferredTheme()).isEqualTo(ThemePreference.NOCTURNE);
        assertThat(response.createdAt()).isEqualTo(now);
        assertThat(response.updatedAt()).isEqualTo(now);
    }

    @Test
    void deveLancarExcecaoQuandoUsuarioNaoForEncontradoNaConsulta() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findProfileById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userProfileService.getProfile(userId))
                .isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void deveAtualizarNomeEIdiomaPreferidoSemAlterarSenha() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);
        OffsetDateTime updatedAt = OffsetDateTime.now(ZoneOffset.UTC);

        User currentUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$currentHash")
                .preferredLanguage("pt-BR")
                .createdAt(createdAt)
                .updatedAt(createdAt)
                .build();

        User refreshedUser = User.builder()
                .id(userId)
                .name("Mateus Silva")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$currentHash")
                .preferredLanguage("en-US")
                .preferredTheme(ThemePreference.LIMINAR)
                .createdAt(createdAt)
                .updatedAt(updatedAt)
                .build();

        UpdateUserProfileRequest request = new UpdateUserProfileRequest(
                "  Mateus Silva  ",
                "en-US",
                ThemePreference.LIMINAR,
                null,
                null
        );

        when(userRepository.findProfileById(userId))
                .thenReturn(Optional.of(currentUser))
                .thenReturn(Optional.of(refreshedUser));
        when(userRepository.updateProfileById(userId, "Mateus Silva", "$2a$10$currentHash", "en-US", "LIMINAR"))
                .thenReturn(1);

        UserProfileResponse response = userProfileService.updateProfile(userId, request);

        assertThat(response.name()).isEqualTo("Mateus Silva");
        assertThat(response.preferredLanguage()).isEqualTo("en-US");
        assertThat(response.preferredTheme()).isEqualTo(ThemePreference.LIMINAR);
        verify(passwordEncoder, never()).matches(anyString(), anyString());
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository).updateProfileById(userId, "Mateus Silva", "$2a$10$currentHash", "en-US", "LIMINAR");
    }

    @Test
    void deveAtualizarSenhaQuandoSenhaAtualForValida() {
        UUID userId = UUID.randomUUID();
        User currentUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$oldHash")
                .preferredLanguage("pt-BR")
                .build();

        User refreshedUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$newHash")
                .preferredLanguage("pt-BR")
                .build();

        UpdateUserProfileRequest request = new UpdateUserProfileRequest(null, null, "SenhaAtual1", "NovaSenha2");

        when(userRepository.findProfileById(userId))
                .thenReturn(Optional.of(currentUser))
                .thenReturn(Optional.of(refreshedUser));
        when(passwordEncoder.matches("SenhaAtual1", "$2a$10$oldHash")).thenReturn(true);
        when(passwordEncoder.encode("NovaSenha2")).thenReturn("$2a$10$newHash");
        when(userRepository.updateProfileById(userId, "Mateus", "$2a$10$newHash", "pt-BR", "NOCTURNE")).thenReturn(1);

        UserProfileResponse response = userProfileService.updateProfile(userId, request);

        assertThat(response.id()).isEqualTo(userId);
        verify(passwordEncoder).encode("NovaSenha2");
        verify(userRepository).updateProfileById(userId, "Mateus", "$2a$10$newHash", "pt-BR", "NOCTURNE");
    }

    @Test
    void deveLancarExcecaoQuandoSenhaAtualEstiverAusenteNaTrocaDeSenha() {
        UUID userId = UUID.randomUUID();
        User currentUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$oldHash")
                .preferredLanguage("pt-BR")
                .build();

        UpdateUserProfileRequest request = new UpdateUserProfileRequest(null, null, null, "NovaSenha2");

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(currentUser));

        assertThatThrownBy(() -> userProfileService.updateProfile(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("currentPassword", "profile.error.currentPasswordRequired");

        verify(userRepository, never()).updateProfileById(any(), any(), any(), any(), any());
    }

    @Test
    void deveLancarExcecaoQuandoNovaSenhaEstiverAusenteComSenhaAtualInformada() {
        UUID userId = UUID.randomUUID();
        User currentUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$oldHash")
                .preferredLanguage("pt-BR")
                .build();

        UpdateUserProfileRequest request = new UpdateUserProfileRequest(null, null, "SenhaAtual1", null);

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(currentUser));

        assertThatThrownBy(() -> userProfileService.updateProfile(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("newPassword", "profile.error.newPasswordRequired");

        verify(userRepository, never()).updateProfileById(any(), any(), any(), any(), any());
    }

    @Test
    void deveLancarExcecaoQuandoSenhaAtualEstiverIncorreta() {
        UUID userId = UUID.randomUUID();
        User currentUser = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$oldHash")
                .preferredLanguage("pt-BR")
                .build();

        UpdateUserProfileRequest request = new UpdateUserProfileRequest(null, null, "SenhaErrada1", "NovaSenha2");

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(currentUser));
        when(passwordEncoder.matches("SenhaErrada1", "$2a$10$oldHash")).thenReturn(false);

        assertThatThrownBy(() -> userProfileService.updateProfile(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("currentPassword", "profile.error.invalidCurrentPassword");

        verify(userRepository, never()).updateProfileById(any(), any(), any(), any(), any());
    }

    @Test
    void deveLancarExcecaoQuandoUsuarioNaoForEncontradoNaAtualizacao() {
        UUID userId = UUID.randomUUID();
        UpdateUserProfileRequest request = new UpdateUserProfileRequest("Novo Nome", null, null, null);

        when(userRepository.findProfileById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userProfileService.updateProfile(userId, request))
                .isInstanceOf(UserNotFoundException.class);
    }
}
