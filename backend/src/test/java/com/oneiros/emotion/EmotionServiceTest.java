package com.oneiros.emotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.EmotionAlreadyExistsException;
import com.oneiros.common.exception.EmotionNotFoundException;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@ExtendWith(MockitoExtension.class)
class EmotionServiceTest {

    @Mock
    private EmotionRepository emotionRepository;

    @InjectMocks
    private EmotionService emotionService;

    @Test
    void deveListarApenasEmocoesDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        Emotion emotion = Emotion.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .name("Serenidade")
                .colorHex("#38BDF8")
                .createdAt(now)
                .build();

        EmotionFilter filter = new EmotionFilter("  Ser  ");
        Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        when(emotionRepository.searchByUserId(userId, new EmotionFilter("Ser"), pageable))
                .thenReturn(new PageImpl<>(List.of(emotion), pageable, 1));

        PageResponse<EmotionResponse> result = emotionService.list(userId, filter, pageable);

        assertThat(result.content()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.content().getFirst().id()).isEqualTo(emotion.getId());
        assertThat(result.content().getFirst().name()).isEqualTo("Serenidade");
        assertThat(result.content().getFirst().colorHex()).isEqualTo("#38BDF8");
        verify(emotionRepository).searchByUserId(userId, new EmotionFilter("Ser"), pageable);
    }

    @Test
    void deveRetornarEmocaoQuandoPertencerAoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        Emotion emotion = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Curiosidade")
                .colorHex("#A855F7")
                .createdAt(now)
                .build();

        when(emotionRepository.findByIdAndUserId(emotionId, userId)).thenReturn(Optional.of(emotion));

        EmotionResponse response = emotionService.getById(userId, emotionId);

        assertThat(response.id()).isEqualTo(emotionId);
        assertThat(response.name()).isEqualTo("Curiosidade");
        assertThat(response.colorHex()).isEqualTo("#A855F7");
    }

    @Test
    void deveImpedirConsultaDeEmocaoDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();

        when(emotionRepository.findByIdAndUserId(emotionId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> emotionService.getById(otherUserId, emotionId))
                .isInstanceOf(EmotionNotFoundException.class);
    }

    @Test
    void deveCriarEmocaoAplicandoCorPadraoQuandoColorHexForOmitido() {
        UUID userId = UUID.randomUUID();
        UUID savedId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        EmotionRequest request = new EmotionRequest("  Calma  ", null);

        when(emotionRepository.existsByUserIdAndNameIgnoreCase(userId, "Calma")).thenReturn(false);
        when(emotionRepository.save(any(Emotion.class))).thenAnswer(invocation -> {
            Emotion entity = invocation.getArgument(0);
            return Emotion.builder()
                    .id(savedId)
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .colorHex(entity.getColorHex())
                    .createdAt(now)
                    .build();
        });

        EmotionResponse response = emotionService.create(userId, request);

        ArgumentCaptor<Emotion> captor = ArgumentCaptor.forClass(Emotion.class);
        verify(emotionRepository).save(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getName()).isEqualTo("Calma");
        assertThat(captor.getValue().getColorHex()).isEqualTo("#64748B");
        assertThat(response.id()).isEqualTo(savedId);
        assertThat(response.colorHex()).isEqualTo("#64748B");
    }

    @Test
    void deveCriarEmocaoNormalizandoHexadecimalParaMaiusculo() {
        UUID userId = UUID.randomUUID();
        EmotionRequest request = new EmotionRequest("Alegria", "#22c55e");

        when(emotionRepository.existsByUserIdAndNameIgnoreCase(userId, "Alegria")).thenReturn(false);
        when(emotionRepository.save(any(Emotion.class))).thenAnswer(invocation -> {
            Emotion entity = invocation.getArgument(0);
            return Emotion.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .colorHex(entity.getColorHex())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        EmotionResponse response = emotionService.create(userId, request);

        assertThat(response.name()).isEqualTo("Alegria");
        assertThat(response.colorHex()).isEqualTo("#22C55E");
    }

    @Test
    void deveRejeitarCriacaoQuandoNomeDeEmocaoJaExistirParaOMesmoUsuario() {
        UUID userId = UUID.randomUUID();
        EmotionRequest request = new EmotionRequest("Alegria", "#22C55E");

        when(emotionRepository.existsByUserIdAndNameIgnoreCase(userId, "Alegria")).thenReturn(true);

        assertThatThrownBy(() -> emotionService.create(userId, request))
                .isInstanceOf(EmotionAlreadyExistsException.class);

        verify(emotionRepository, never()).save(any());
    }

    @Test
    void devePermitirMesmoNomeDeEmocaoParaUsuariosDiferentes() {
        UUID firstUserId = UUID.randomUUID();
        UUID secondUserId = UUID.randomUUID();
        EmotionRequest request = new EmotionRequest("Nostalgia", "#F59E0B");

        when(emotionRepository.existsByUserIdAndNameIgnoreCase(firstUserId, "Nostalgia")).thenReturn(false);
        when(emotionRepository.existsByUserIdAndNameIgnoreCase(secondUserId, "Nostalgia")).thenReturn(false);
        when(emotionRepository.save(any(Emotion.class))).thenAnswer(invocation -> {
            Emotion entity = invocation.getArgument(0);
            return Emotion.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .colorHex(entity.getColorHex())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        EmotionResponse firstResponse = emotionService.create(firstUserId, request);
        EmotionResponse secondResponse = emotionService.create(secondUserId, request);

        assertThat(firstResponse.name()).isEqualTo("Nostalgia");
        assertThat(secondResponse.name()).isEqualTo("Nostalgia");
        verify(emotionRepository).existsByUserIdAndNameIgnoreCase(firstUserId, "Nostalgia");
        verify(emotionRepository).existsByUserIdAndNameIgnoreCase(secondUserId, "Nostalgia");
    }

    @Test
    void deveAtualizarEmocaoDoUsuarioAutenticadoComCorNormalizada() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);

        Emotion existing = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Medo")
                .colorHex("#64748B")
                .createdAt(createdAt)
                .build();

        Emotion refreshed = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Inquietude")
                .colorHex("#EF4444")
                .createdAt(createdAt)
                .build();

        EmotionRequest request = new EmotionRequest("  Inquietude  ", "#ef4444");

        when(emotionRepository.findByIdAndUserId(emotionId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(emotionRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Inquietude", emotionId))
                .thenReturn(false);
        when(emotionRepository.updateByIdAndUserId(emotionId, userId, "Inquietude", "#EF4444"))
                .thenReturn(1);

        EmotionResponse response = emotionService.update(userId, emotionId, request);

        assertThat(response.name()).isEqualTo("Inquietude");
        assertThat(response.colorHex()).isEqualTo("#EF4444");
        verify(emotionRepository).updateByIdAndUserId(emotionId, userId, "Inquietude", "#EF4444");
    }

    @Test
    void deveAplicarCorPadraoNaAtualizacaoQuandoColorHexForOmitido() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();

        Emotion existing = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Medo")
                .colorHex("#EF4444")
                .build();

        Emotion refreshed = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Medo")
                .colorHex("#64748B")
                .build();

        EmotionRequest request = new EmotionRequest("Medo", null);

        when(emotionRepository.findByIdAndUserId(emotionId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(emotionRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Medo", emotionId))
                .thenReturn(false);
        when(emotionRepository.updateByIdAndUserId(emotionId, userId, "Medo", "#64748B"))
                .thenReturn(1);

        EmotionResponse response = emotionService.update(userId, emotionId, request);

        assertThat(response.colorHex()).isEqualTo("#64748B");
        verify(emotionRepository).updateByIdAndUserId(emotionId, userId, "Medo", "#64748B");
    }

    @Test
    void deveRejeitarAtualizacaoQuandoNomeJaPertencerAOutraEmocaoDoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        Emotion existing = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Calma")
                .colorHex("#64748B")
                .build();

        EmotionRequest request = new EmotionRequest("Alegria", "#22C55E");

        when(emotionRepository.findByIdAndUserId(emotionId, userId)).thenReturn(Optional.of(existing));
        when(emotionRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Alegria", emotionId))
                .thenReturn(true);

        assertThatThrownBy(() -> emotionService.update(userId, emotionId, request))
                .isInstanceOf(EmotionAlreadyExistsException.class);

        verify(emotionRepository, never()).updateByIdAndUserId(any(), any(), any(), any());
    }

    @Test
    void deveImpedirAtualizacaoDeEmocaoDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        EmotionRequest request = new EmotionRequest("Alterada", "#112233");

        when(emotionRepository.findByIdAndUserId(emotionId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> emotionService.update(otherUserId, emotionId, request))
                .isInstanceOf(EmotionNotFoundException.class);

        verify(emotionRepository, never()).updateByIdAndUserId(any(), any(), any(), any());
    }

    @Test
    void deveExcluirEmocaoDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();

        when(emotionRepository.deleteByIdAndUserId(emotionId, userId)).thenReturn(1);

        emotionService.delete(userId, emotionId);

        verify(emotionRepository).deleteByIdAndUserId(emotionId, userId);
    }

    @Test
    void deveImpedirExclusaoDeEmocaoDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();

        when(emotionRepository.deleteByIdAndUserId(emotionId, otherUserId)).thenReturn(0);

        assertThatThrownBy(() -> emotionService.delete(otherUserId, emotionId))
                .isInstanceOf(EmotionNotFoundException.class);
    }
}
