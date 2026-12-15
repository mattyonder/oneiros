package com.oneiros.symbolcategory;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.SymbolCategoryAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryInUseException;
import com.oneiros.common.exception.SymbolCategoryNotFoundException;
import com.oneiros.symbol.SymbolRepository;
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
class SymbolCategoryServiceTest {

    @Mock
    private SymbolCategoryRepository symbolCategoryRepository;

    @Mock
    private SymbolRepository symbolRepository;

    @InjectMocks
    private SymbolCategoryService symbolCategoryService;

    @Test
    void deveListarApenasCategoriasDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SymbolCategory category = SymbolCategory.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .name("Natureza")
                .description("Elementos naturais observados nos relatos")
                .createdAt(now)
                .build();

        SymbolCategoryFilter filter = new SymbolCategoryFilter("  Nat  ");
        Pageable requestPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        when(symbolCategoryRepository.searchByUserId(userId, new SymbolCategoryFilter("Nat"), requestPageable))
                .thenReturn(new PageImpl<>(List.of(category), requestPageable, 1));

        PageResponse<SymbolCategoryResponse> result = symbolCategoryService.list(userId, filter, requestPageable);

        assertThat(result.content()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.content().getFirst().id()).isEqualTo(category.getId());
        assertThat(result.content().getFirst().name()).isEqualTo("Natureza");
        assertThat(result.content().getFirst().description()).isEqualTo("Elementos naturais observados nos relatos");
        verify(symbolCategoryRepository).searchByUserId(userId, new SymbolCategoryFilter("Nat"), requestPageable);
    }

    @Test
    void deveRetornarCategoriaQuandoPertencerAoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Lugares")
                .description("Ambientes recorrentes")
                .createdAt(now)
                .build();

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(category));

        SymbolCategoryResponse response = symbolCategoryService.getById(userId, categoryId);

        assertThat(response.id()).isEqualTo(categoryId);
        assertThat(response.name()).isEqualTo("Lugares");
    }

    @Test
    void deveImpedirConsultaDeCategoriaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolCategoryService.getById(otherUserId, categoryId))
                .isInstanceOf(SymbolCategoryNotFoundException.class);
    }

    @Test
    void deveCriarCategoriaComNomeEDescricaoNormalizados() {
        UUID userId = UUID.randomUUID();
        UUID savedId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SymbolCategoryRequest request = new SymbolCategoryRequest("  Objetos  ", "   ");

        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCase(userId, "Objetos")).thenReturn(false);
        when(symbolCategoryRepository.save(any(SymbolCategory.class))).thenAnswer(invocation -> {
            SymbolCategory entity = invocation.getArgument(0);
            return SymbolCategory.builder()
                    .id(savedId)
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .description(entity.getDescription())
                    .createdAt(now)
                    .build();
        });

        SymbolCategoryResponse response = symbolCategoryService.create(userId, request);

        ArgumentCaptor<SymbolCategory> captor = ArgumentCaptor.forClass(SymbolCategory.class);
        verify(symbolCategoryRepository).save(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getName()).isEqualTo("Objetos");
        assertThat(captor.getValue().getDescription()).isNull();
        assertThat(response.id()).isEqualTo(savedId);
        assertThat(response.name()).isEqualTo("Objetos");
        assertThat(response.description()).isNull();
    }

    @Test
    void deveRejeitarCriacaoQuandoNomeJaExistirParaOMesmoUsuario() {
        UUID userId = UUID.randomUUID();
        SymbolCategoryRequest request = new SymbolCategoryRequest("Natureza", "Duplicada");

        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCase(userId, "Natureza")).thenReturn(true);

        assertThatThrownBy(() -> symbolCategoryService.create(userId, request))
                .isInstanceOf(SymbolCategoryAlreadyExistsException.class);

        verify(symbolCategoryRepository, never()).save(any());
    }

    @Test
    void devePermitirMesmoNomeDeCategoriaParaUsuariosDiferentes() {
        UUID firstUserId = UUID.randomUUID();
        UUID secondUserId = UUID.randomUUID();
        SymbolCategoryRequest request = new SymbolCategoryRequest("Natureza", null);

        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCase(firstUserId, "Natureza")).thenReturn(false);
        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCase(secondUserId, "Natureza")).thenReturn(false);
        when(symbolCategoryRepository.save(any(SymbolCategory.class))).thenAnswer(invocation -> {
            SymbolCategory entity = invocation.getArgument(0);
            return SymbolCategory.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .name(entity.getName())
                    .description(entity.getDescription())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        SymbolCategoryResponse firstResponse = symbolCategoryService.create(firstUserId, request);
        SymbolCategoryResponse secondResponse = symbolCategoryService.create(secondUserId, request);

        assertThat(firstResponse.name()).isEqualTo("Natureza");
        assertThat(secondResponse.name()).isEqualTo("Natureza");
        verify(symbolCategoryRepository).existsByUserIdAndNameIgnoreCase(firstUserId, "Natureza");
        verify(symbolCategoryRepository).existsByUserIdAndNameIgnoreCase(secondUserId, "Natureza");
    }

    @Test
    void deveAtualizarCategoriaDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);

        SymbolCategory existing = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Natureza")
                .description("Antiga")
                .createdAt(createdAt)
                .build();

        SymbolCategory updated = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Elementos")
                .description("Nova descrição")
                .createdAt(createdAt)
                .build();

        SymbolCategoryRequest request = new SymbolCategoryRequest("  Elementos ", "  Nova descrição  ");

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(updated));
        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Elementos", categoryId))
                .thenReturn(false);
        when(symbolCategoryRepository.updateByIdAndUserId(categoryId, userId, "Elementos", "Nova descrição"))
                .thenReturn(1);

        SymbolCategoryResponse response = symbolCategoryService.update(userId, categoryId, request);

        assertThat(response.id()).isEqualTo(categoryId);
        assertThat(response.name()).isEqualTo("Elementos");
        assertThat(response.description()).isEqualTo("Nova descrição");
        verify(symbolCategoryRepository).updateByIdAndUserId(categoryId, userId, "Elementos", "Nova descrição");
    }

    @Test
    void deveRejeitarAtualizacaoQuandoNomeJaPertencerAOutraCategoriaDoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        SymbolCategory existing = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Objetos")
                .build();

        SymbolCategoryRequest request = new SymbolCategoryRequest("Natureza", null);

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(existing));
        when(symbolCategoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Natureza", categoryId))
                .thenReturn(true);

        assertThatThrownBy(() -> symbolCategoryService.update(userId, categoryId, request))
                .isInstanceOf(SymbolCategoryAlreadyExistsException.class);

        verify(symbolCategoryRepository, never()).updateByIdAndUserId(any(), any(), any(), any());
    }

    @Test
    void deveImpedirAtualizacaoDeCategoriaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        SymbolCategoryRequest request = new SymbolCategoryRequest("Alterada", null);

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolCategoryService.update(otherUserId, categoryId, request))
                .isInstanceOf(SymbolCategoryNotFoundException.class);

        verify(symbolCategoryRepository, never()).updateByIdAndUserId(any(), any(), any(), any());
    }

    @Test
    void deveExcluirCategoriaSemSimbolosVinculados() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        SymbolCategory existing = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Temporária")
                .build();

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(existing));
        when(symbolRepository.existsByCategoryIdAndUserId(categoryId, userId)).thenReturn(false);
        when(symbolCategoryRepository.deleteByIdAndUserId(categoryId, userId)).thenReturn(1);

        symbolCategoryService.delete(userId, categoryId);

        verify(symbolCategoryRepository).deleteByIdAndUserId(categoryId, userId);
    }

    @Test
    void deveRejeitarExclusaoDeCategoriaComSimbolosVinculados() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        SymbolCategory existing = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Natureza")
                .build();

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(existing));
        when(symbolRepository.existsByCategoryIdAndUserId(categoryId, userId)).thenReturn(true);

        assertThatThrownBy(() -> symbolCategoryService.delete(userId, categoryId))
                .isInstanceOf(SymbolCategoryInUseException.class);

        verify(symbolCategoryRepository, never()).deleteByIdAndUserId(any(), any());
    }

    @Test
    void deveImpedirExclusaoDeCategoriaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolCategoryService.delete(otherUserId, categoryId))
                .isInstanceOf(SymbolCategoryNotFoundException.class);

        verify(symbolCategoryRepository, never()).deleteByIdAndUserId(any(), any());
    }
}
