package com.oneiros.tag;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.TagAlreadyExistsException;
import com.oneiros.common.exception.TagNotFoundException;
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
class TagServiceTest {

    @Mock
    private TagRepository tagRepository;

    @InjectMocks
    private TagService tagService;

    @Test
    void deveListarApenasTagsDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        Tag tag = Tag.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .name("Infância")
                .createdAt(now)
                .build();

        TagFilter filter = new TagFilter("  Inf  ");
        Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        when(tagRepository.searchByUserId(userId, new TagFilter("Inf"), pageable))
                .thenReturn(new PageImpl<>(List.of(tag), pageable, 1));

        PageResponse<TagResponse> result = tagService.list(userId, filter, pageable);

        assertThat(result.content()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.content().getFirst().id()).isEqualTo(tag.getId());
        assertThat(result.content().getFirst().name()).isEqualTo("Infância");
        verify(tagRepository).searchByUserId(userId, new TagFilter("Inf"), pageable);
    }

    @Test
    void deveRetornarTagQuandoPertencerAoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        Tag tag = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Viagem")
                .createdAt(now)
                .build();

        when(tagRepository.findByIdAndUserId(tagId, userId)).thenReturn(Optional.of(tag));

        TagResponse response = tagService.getById(userId, tagId);

        assertThat(response.id()).isEqualTo(tagId);
        assertThat(response.name()).isEqualTo("Viagem");
    }

    @Test
    void deveImpedirConsultaDeTagDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        when(tagRepository.findByIdAndUserId(tagId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> tagService.getById(otherUserId, tagId))
                .isInstanceOf(TagNotFoundException.class);
    }

    @Test
    void deveCriarTagComNomeNormalizado() {
        UUID userId = UUID.randomUUID();
        UUID savedId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        TagRequest request = new TagRequest("  Trabalho  ");

        when(tagRepository.existsByUserIdAndNameIgnoreCase(userId, "Trabalho")).thenReturn(false);
        when(tagRepository.save(any(Tag.class))).thenAnswer(invocation -> {
            Tag entity = invocation.getArgument(0);
            return Tag.builder()
                    .id(savedId)
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .createdAt(now)
                    .build();
        });

        TagResponse response = tagService.create(userId, request);

        ArgumentCaptor<Tag> captor = ArgumentCaptor.forClass(Tag.class);
        verify(tagRepository).save(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getName()).isEqualTo("Trabalho");
        assertThat(response.id()).isEqualTo(savedId);
        assertThat(response.name()).isEqualTo("Trabalho");
    }

    @Test
    void deveRejeitarCriacaoQuandoNomeDeTagJaExistirParaOMesmoUsuario() {
        UUID userId = UUID.randomUUID();
        TagRequest request = new TagRequest("Família");

        when(tagRepository.existsByUserIdAndNameIgnoreCase(userId, "Família")).thenReturn(true);

        assertThatThrownBy(() -> tagService.create(userId, request))
                .isInstanceOf(TagAlreadyExistsException.class);

        verify(tagRepository, never()).save(any());
    }

    @Test
    void devePermitirMesmoNomeDeTagParaUsuariosDiferentes() {
        UUID firstUserId = UUID.randomUUID();
        UUID secondUserId = UUID.randomUUID();
        TagRequest request = new TagRequest("Família");

        when(tagRepository.existsByUserIdAndNameIgnoreCase(firstUserId, "Família")).thenReturn(false);
        when(tagRepository.existsByUserIdAndNameIgnoreCase(secondUserId, "Família")).thenReturn(false);
        when(tagRepository.save(any(Tag.class))).thenAnswer(invocation -> {
            Tag entity = invocation.getArgument(0);
            return Tag.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        TagResponse firstResponse = tagService.create(firstUserId, request);
        TagResponse secondResponse = tagService.create(secondUserId, request);

        assertThat(firstResponse.name()).isEqualTo("Família");
        assertThat(secondResponse.name()).isEqualTo("Família");
        verify(tagRepository).existsByUserIdAndNameIgnoreCase(firstUserId, "Família");
        verify(tagRepository).existsByUserIdAndNameIgnoreCase(secondUserId, "Família");
    }

    @Test
    void deveAtualizarTagDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);

        Tag existing = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Viagem")
                .createdAt(createdAt)
                .build();

        Tag refreshed = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Travessia")
                .createdAt(createdAt)
                .build();

        TagRequest request = new TagRequest("  Travessia  ");

        when(tagRepository.findByIdAndUserId(tagId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(tagRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Travessia", tagId)).thenReturn(false);
        when(tagRepository.updateByIdAndUserId(tagId, userId, "Travessia")).thenReturn(1);

        TagResponse response = tagService.update(userId, tagId, request);

        assertThat(response.id()).isEqualTo(tagId);
        assertThat(response.name()).isEqualTo("Travessia");
        verify(tagRepository).updateByIdAndUserId(tagId, userId, "Travessia");
    }

    @Test
    void deveRejeitarAtualizacaoQuandoNomeJaPertencerAOutraTagDoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        Tag existing = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Viagem")
                .build();

        TagRequest request = new TagRequest("Família");

        when(tagRepository.findByIdAndUserId(tagId, userId)).thenReturn(Optional.of(existing));
        when(tagRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Família", tagId)).thenReturn(true);

        assertThatThrownBy(() -> tagService.update(userId, tagId, request))
                .isInstanceOf(TagAlreadyExistsException.class);

        verify(tagRepository, never()).updateByIdAndUserId(any(), any(), any());
    }

    @Test
    void deveImpedirAtualizacaoDeTagDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        TagRequest request = new TagRequest("Alterada");

        when(tagRepository.findByIdAndUserId(tagId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> tagService.update(otherUserId, tagId, request))
                .isInstanceOf(TagNotFoundException.class);

        verify(tagRepository, never()).updateByIdAndUserId(any(), any(), any());
    }

    @Test
    void deveExcluirTagDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        when(tagRepository.deleteByIdAndUserId(tagId, userId)).thenReturn(1);

        tagService.delete(userId, tagId);

        verify(tagRepository).deleteByIdAndUserId(tagId, userId);
    }

    @Test
    void deveImpedirExclusaoDeTagDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        when(tagRepository.deleteByIdAndUserId(tagId, otherUserId)).thenReturn(0);

        assertThatThrownBy(() -> tagService.delete(otherUserId, tagId))
                .isInstanceOf(TagNotFoundException.class);
    }
}
