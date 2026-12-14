package com.oneiros.symbol;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.SymbolAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryNotFoundException;
import com.oneiros.common.exception.SymbolNotFoundException;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.symbolcategory.SymbolCategoryRepository;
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

@ExtendWith(MockitoExtension.class)
class SymbolServiceTest {

    @Mock
    private SymbolRepository symbolRepository;

    @Mock
    private SymbolCategoryRepository symbolCategoryRepository;

    @InjectMocks
    private SymbolService symbolService;

    @Test
    void deveListarApenasSimbolosDoUsuarioAutenticadoComNomeDaCategoria() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        Symbol symbol = Symbol.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .categoryId(categoryId)
                .name("Mar")
                .personalNotes("Anotação livre sobre cenas no litoral")
                .createdAt(now)
                .updatedAt(now)
                .build();

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Natureza")
                .build();

        when(symbolRepository.findAllByUserId(userId)).thenReturn(List.of(symbol));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));

        List<SymbolResponse> result = symbolService.list(userId, null);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().name()).isEqualTo("Mar");
        assertThat(result.getFirst().categoryId()).isEqualTo(categoryId);
        assertThat(result.getFirst().categoryName()).isEqualTo("Natureza");
        assertThat(result.getFirst().personalNotes()).isEqualTo("Anotação livre sobre cenas no litoral");
        verify(symbolRepository).findAllByUserId(userId);
    }

    @Test
    void deveFiltrarSimbolosPorCategoriaDentroDaContaDoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();

        Symbol symbol = Symbol.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .categoryId(categoryId)
                .name("Chave")
                .build();

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Objetos")
                .build();

        when(symbolRepository.findAllByUserIdAndCategoryId(userId, categoryId)).thenReturn(List.of(symbol));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));

        List<SymbolResponse> result = symbolService.list(userId, categoryId);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().name()).isEqualTo("Chave");
        assertThat(result.getFirst().categoryName()).isEqualTo("Objetos");
        verify(symbolRepository).findAllByUserIdAndCategoryId(userId, categoryId);
    }

    @Test
    void deveImpedirConsultaDeSimboloDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();

        when(symbolRepository.findByIdAndUserId(symbolId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolService.getById(otherUserId, symbolId))
                .isInstanceOf(SymbolNotFoundException.class);
    }

    @Test
    void deveCriarSimboloComCategoriaPropriaEAnotacoesLivres() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID savedId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Lugares")
                .build();

        SymbolRequest request = new SymbolRequest(categoryId, "  Casa Antiga  ", "  Lembra a casa da infância  ");

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(category));
        when(symbolRepository.existsByUserIdAndNameIgnoreCase(userId, "Casa Antiga")).thenReturn(false);
        when(symbolRepository.save(any(Symbol.class))).thenAnswer(invocation -> {
            Symbol entity = invocation.getArgument(0);
            return Symbol.builder()
                    .id(savedId)
                    .userId(entity.getUserId())
                    .categoryId(entity.getCategoryId())
                    .name(entity.getName())
                    .personalNotes(entity.getPersonalNotes())
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
        });

        SymbolResponse response = symbolService.create(userId, request);

        ArgumentCaptor<Symbol> captor = ArgumentCaptor.forClass(Symbol.class);
        verify(symbolRepository).save(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getCategoryId()).isEqualTo(categoryId);
        assertThat(captor.getValue().getName()).isEqualTo("Casa Antiga");
        assertThat(captor.getValue().getPersonalNotes()).isEqualTo("Lembra a casa da infância");
        assertThat(response.id()).isEqualTo(savedId);
        assertThat(response.categoryName()).isEqualTo("Lugares");
    }

    @Test
    void deveImpedirCriacaoDeSimboloUsandoCategoriaDeOutroUsuario() {
        UUID userId = UUID.randomUUID();
        UUID foreignCategoryId = UUID.randomUUID();
        SymbolRequest request = new SymbolRequest(foreignCategoryId, "Espelho", "Nota pessoal");

        when(symbolCategoryRepository.findByIdAndUserId(foreignCategoryId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolService.create(userId, request))
                .isInstanceOf(SymbolCategoryNotFoundException.class);

        verify(symbolRepository, never()).save(any());
    }

    @Test
    void deveRejeitarCriacaoQuandoNomeDeSimboloJaExistirParaOMesmoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Natureza")
                .build();

        SymbolRequest request = new SymbolRequest(categoryId, "Água", null);

        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(category));
        when(symbolRepository.existsByUserIdAndNameIgnoreCase(userId, "Água")).thenReturn(true);

        assertThatThrownBy(() -> symbolService.create(userId, request))
                .isInstanceOf(SymbolAlreadyExistsException.class);

        verify(symbolRepository, never()).save(any());
    }

    @Test
    void devePermitirMesmoNomeDeSimboloParaUsuariosDiferentes() {
        UUID firstUserId = UUID.randomUUID();
        UUID secondUserId = UUID.randomUUID();
        UUID firstCategoryId = UUID.randomUUID();
        UUID secondCategoryId = UUID.randomUUID();

        SymbolCategory firstCategory = SymbolCategory.builder()
                .id(firstCategoryId)
                .userId(firstUserId)
                .name("Natureza")
                .build();
        SymbolCategory secondCategory = SymbolCategory.builder()
                .id(secondCategoryId)
                .userId(secondUserId)
                .name("Elementos")
                .build();

        when(symbolCategoryRepository.findByIdAndUserId(firstCategoryId, firstUserId))
                .thenReturn(Optional.of(firstCategory));
        when(symbolCategoryRepository.findByIdAndUserId(secondCategoryId, secondUserId))
                .thenReturn(Optional.of(secondCategory));
        when(symbolRepository.existsByUserIdAndNameIgnoreCase(firstUserId, "Fogo")).thenReturn(false);
        when(symbolRepository.existsByUserIdAndNameIgnoreCase(secondUserId, "Fogo")).thenReturn(false);
        when(symbolRepository.save(any(Symbol.class))).thenAnswer(invocation -> {
            Symbol entity = invocation.getArgument(0);
            return Symbol.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .categoryId(entity.getCategoryId())
                    .name(entity.getName())
                    .personalNotes(entity.getPersonalNotes())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .updatedAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        SymbolResponse firstResponse = symbolService.create(
                firstUserId,
                new SymbolRequest(firstCategoryId, "Fogo", null)
        );
        SymbolResponse secondResponse = symbolService.create(
                secondUserId,
                new SymbolRequest(secondCategoryId, "Fogo", "Nota própria")
        );

        assertThat(firstResponse.name()).isEqualTo("Fogo");
        assertThat(firstResponse.personalNotes()).isNull();
        assertThat(secondResponse.name()).isEqualTo("Fogo");
        assertThat(secondResponse.personalNotes()).isEqualTo("Nota própria");
    }

    @Test
    void deveAtualizarSimboloDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID oldCategoryId = UUID.randomUUID();
        UUID newCategoryId = UUID.randomUUID();
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(2);
        OffsetDateTime updatedAt = OffsetDateTime.now(ZoneOffset.UTC);

        Symbol existing = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(oldCategoryId)
                .name("Ponte")
                .personalNotes("Antiga nota")
                .createdAt(createdAt)
                .updatedAt(createdAt)
                .build();

        Symbol refreshed = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(newCategoryId)
                .name("Ponte de Pedra")
                .personalNotes("Nova associação pessoal")
                .createdAt(createdAt)
                .updatedAt(updatedAt)
                .build();

        SymbolCategory newCategory = SymbolCategory.builder()
                .id(newCategoryId)
                .userId(userId)
                .name("Construções")
                .build();

        SymbolRequest request = new SymbolRequest(newCategoryId, "  Ponte de Pedra  ", "  Nova associação pessoal  ");

        when(symbolRepository.findByIdAndUserId(symbolId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(symbolCategoryRepository.findByIdAndUserId(newCategoryId, userId))
                .thenReturn(Optional.of(newCategory));
        when(symbolRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Ponte de Pedra", symbolId))
                .thenReturn(false);
        when(symbolRepository.updateByIdAndUserId(
                symbolId,
                userId,
                newCategoryId,
                "Ponte de Pedra",
                "Nova associação pessoal"
        )).thenReturn(1);

        SymbolResponse response = symbolService.update(userId, symbolId, request);

        assertThat(response.id()).isEqualTo(symbolId);
        assertThat(response.categoryId()).isEqualTo(newCategoryId);
        assertThat(response.categoryName()).isEqualTo("Construções");
        assertThat(response.name()).isEqualTo("Ponte de Pedra");
        assertThat(response.personalNotes()).isEqualTo("Nova associação pessoal");
    }

    @Test
    void deveImpedirAtualizacaoDeSimboloDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        SymbolRequest request = new SymbolRequest(UUID.randomUUID(), "Alterado", null);

        when(symbolRepository.findByIdAndUserId(symbolId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolService.update(otherUserId, symbolId, request))
                .isInstanceOf(SymbolNotFoundException.class);

        verify(symbolRepository, never()).updateByIdAndUserId(any(), any(), any(), any(), any());
    }

    @Test
    void deveImpedirAtualizacaoParaCategoriaDeOutroUsuario() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID foreignCategoryId = UUID.randomUUID();

        Symbol existing = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(UUID.randomUUID())
                .name("Ponte")
                .build();

        SymbolRequest request = new SymbolRequest(foreignCategoryId, "Ponte", null);

        when(symbolRepository.findByIdAndUserId(symbolId, userId)).thenReturn(Optional.of(existing));
        when(symbolCategoryRepository.findByIdAndUserId(foreignCategoryId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> symbolService.update(userId, symbolId, request))
                .isInstanceOf(SymbolCategoryNotFoundException.class);

        verify(symbolRepository, never()).updateByIdAndUserId(any(), any(), any(), any(), any());
    }

    @Test
    void deveRejeitarAtualizacaoQuandoNomeJaPertencerAOutroSimboloDoUsuario() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();

        Symbol existing = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(categoryId)
                .name("Ponte")
                .build();

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Lugares")
                .build();

        SymbolRequest request = new SymbolRequest(categoryId, "Mar", null);

        when(symbolRepository.findByIdAndUserId(symbolId, userId)).thenReturn(Optional.of(existing));
        when(symbolCategoryRepository.findByIdAndUserId(categoryId, userId)).thenReturn(Optional.of(category));
        when(symbolRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, "Mar", symbolId)).thenReturn(true);

        assertThatThrownBy(() -> symbolService.update(userId, symbolId, request))
                .isInstanceOf(SymbolAlreadyExistsException.class);

        verify(symbolRepository, never()).updateByIdAndUserId(any(), any(), any(), any(), any());
    }

    @Test
    void deveExcluirSimboloDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();

        when(symbolRepository.deleteByIdAndUserId(symbolId, userId)).thenReturn(1);

        symbolService.delete(userId, symbolId);

        verify(symbolRepository).deleteByIdAndUserId(symbolId, userId);
    }

    @Test
    void deveImpedirExclusaoDeSimboloDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();

        when(symbolRepository.deleteByIdAndUserId(symbolId, otherUserId)).thenReturn(0);

        assertThatThrownBy(() -> symbolService.delete(otherUserId, symbolId))
                .isInstanceOf(SymbolNotFoundException.class);
    }
}
