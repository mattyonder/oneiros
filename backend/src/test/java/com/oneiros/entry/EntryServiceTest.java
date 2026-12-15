package com.oneiros.entry;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.EmotionNotFoundException;
import com.oneiros.common.exception.EntryNotFoundException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.SymbolNotFoundException;
import com.oneiros.common.exception.TagNotFoundException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbol.SymbolRepository;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.symbolcategory.SymbolCategoryRepository;
import com.oneiros.tag.Tag;
import com.oneiros.tag.TagRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@ExtendWith(MockitoExtension.class)
class EntryServiceTest {

    @Mock
    private EntryRepository entryRepository;

    @Mock
    private SymbolRepository symbolRepository;

    @Mock
    private SymbolCategoryRepository symbolCategoryRepository;

    @Mock
    private EmotionRepository emotionRepository;

    @Mock
    private TagRepository tagRepository;

    @InjectMocks
    private EntryService entryService;

    @Test
    void deveCriarSonhoComAtributosEspecificosSeparacaoDeTextosEVinculosMultiplos() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        LocalDate occurredAt = LocalDate.of(2026, 12, 10);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        Symbol symbol = Symbol.builder().id(symbolId).userId(userId).categoryId(categoryId).name("Escada").build();
        SymbolCategory category = SymbolCategory.builder().id(categoryId).userId(userId).name("Lugares").build();
        Emotion emotion = Emotion.builder().id(emotionId).userId(userId).name("Curiosidade").colorHex("#38BDF8").build();
        Tag tag = Tag.builder().id(tagId).userId(userId).name("Noturno").build();

        EntryRequest request = new EntryRequest(
                "  A escada em espiral  ",
                EntryType.DREAM,
                DreamSubtype.LUCID,
                4,
                null,
                occurredAt,
                "  Subia uma escada sem fim até um terraço aberto.  ",
                "  Lembra o prédio antigo onde estudei.  ",
                List.of(symbolId, symbolId),
                List.of(emotionId),
                List.of(tagId)
        );

        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(symbolId))).thenReturn(List.of(symbol));
        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(emotionId))).thenReturn(List.of(emotion));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId))).thenReturn(List.of(tag));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));
        when(entryRepository.saveAndFlush(any(Entry.class))).thenAnswer(invocation -> {
            Entry entity = invocation.getArgument(0);
            return Entry.builder()
                    .id(entryId)
                    .userId(entity.getUserId())
                    .title(entity.getTitle())
                    .entryType(entity.getEntryType())
                    .dreamSubtype(entity.getDreamSubtype())
                    .clarityLevel(entity.getClarityLevel())
                    .language(entity.getLanguage())
                    .occurredAt(entity.getOccurredAt())
                    .rawNarrative(entity.getRawNarrative())
                    .freeAssociations(entity.getFreeAssociations())
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
        });

        EntryResponse response = entryService.create(userId, request);

        ArgumentCaptor<Entry> captor = ArgumentCaptor.forClass(Entry.class);
        verify(entryRepository).saveAndFlush(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getLanguage()).isEqualTo(EntryLanguage.PT);
        assertThat(captor.getValue().getRawNarrative()).isEqualTo("Subia uma escada sem fim até um terraço aberto.");
        assertThat(captor.getValue().getFreeAssociations()).isEqualTo("Lembra o prédio antigo onde estudei.");

        assertThat(response.id()).isEqualTo(entryId);
        assertThat(response.entryType()).isEqualTo(EntryType.DREAM);
        assertThat(response.dreamSubtype()).isEqualTo(DreamSubtype.LUCID);
        assertThat(response.clarityLevel()).isEqualTo(4);
        assertThat(response.symbols()).hasSize(1);
        assertThat(response.symbols().getFirst().categoryName()).isEqualTo("Lugares");
        assertThat(response.emotions()).hasSize(1);
        assertThat(response.tags()).hasSize(1);

        verify(entryRepository).insertEntrySymbol(entryId, symbolId);
        verify(entryRepository).insertEntryEmotion(entryId, emotionId);
        verify(entryRepository).insertEntryTag(entryId, tagId);
    }

    @Test
    void deveCriarReflexaoSemAtributosDeSonho() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        LocalDate occurredAt = LocalDate.of(2026, 12, 11);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        EntryRequest request = new EntryRequest(
                "Reflexão matinal",
                EntryType.REFLECTION,
                null,
                null,
                EntryLanguage.EN,
                occurredAt,
                "Raw descriptive reflection.",
                null,
                null,
                null,
                null
        );

        when(entryRepository.saveAndFlush(any(Entry.class))).thenAnswer(invocation -> {
            Entry entity = invocation.getArgument(0);
            return Entry.builder()
                    .id(entryId)
                    .userId(entity.getUserId())
                    .title(entity.getTitle())
                    .entryType(entity.getEntryType())
                    .dreamSubtype(entity.getDreamSubtype())
                    .clarityLevel(entity.getClarityLevel())
                    .language(entity.getLanguage())
                    .occurredAt(entity.getOccurredAt())
                    .rawNarrative(entity.getRawNarrative())
                    .freeAssociations(entity.getFreeAssociations())
                    .createdAt(now)
                    .updatedAt(now)
                    .build();
        });

        EntryResponse response = entryService.create(userId, request);

        assertThat(response.entryType()).isEqualTo(EntryType.REFLECTION);
        assertThat(response.dreamSubtype()).isNull();
        assertThat(response.clarityLevel()).isNull();
        assertThat(response.language()).isEqualTo(EntryLanguage.EN);
        assertThat(response.freeAssociations()).isNull();
        assertThat(response.symbols()).isEmpty();
        assertThat(response.emotions()).isEmpty();
        assertThat(response.tags()).isEmpty();
    }

    @Test
    void deveRejeitarDreamSubtypeQuandoTipoForReflection() {
        UUID userId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Reflexão inválida",
                EntryType.REFLECTION,
                DreamSubtype.RECURRENT,
                null,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Texto bruto",
                null,
                List.of(),
                List.of(),
                List.of()
        );

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("dreamSubtype", "entry.error.dreamSubtypeOnlyForDream");

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveRejeitarClarityLevelQuandoTipoForReflection() {
        UUID userId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Reflexão inválida",
                EntryType.REFLECTION,
                null,
                3,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Texto bruto",
                null,
                List.of(),
                List.of(),
                List.of()
        );

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("clarityLevel", "entry.error.clarityLevelOnlyForDream");

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveRejeitarClarityLevelForaDaFaixaDeUmACincoParaSonho() {
        UUID userId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Sonho fora da faixa",
                EntryType.DREAM,
                DreamSubtype.COMMON,
                6,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Relato",
                null,
                List.of(),
                List.of(),
                List.of()
        );

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("clarityLevel", "entry.error.clarityLevelRange");

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveImpedirVinculoDeSimboloDeOutroUsuario() {
        UUID userId = UUID.randomUUID();
        UUID foreignSymbolId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Sonho com símbolo alheio",
                EntryType.DREAM,
                DreamSubtype.COMMON,
                3,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Relato",
                null,
                List.of(foreignSymbolId),
                List.of(),
                List.of()
        );

        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(foreignSymbolId))).thenReturn(List.of());

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(SymbolNotFoundException.class);

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveImpedirVinculoDeEmocaoDeOutroUsuario() {
        UUID userId = UUID.randomUUID();
        UUID foreignEmotionId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Sonho com emoção alheia",
                EntryType.DREAM,
                DreamSubtype.NIGHTMARE,
                5,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Relato",
                null,
                List.of(),
                List.of(foreignEmotionId),
                List.of()
        );

        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(foreignEmotionId))).thenReturn(List.of());

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(EmotionNotFoundException.class);

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveImpedirVinculoDeTagDeOutroUsuario() {
        UUID userId = UUID.randomUUID();
        UUID foreignTagId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Reflexão com tag alheia",
                EntryType.REFLECTION,
                null,
                null,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 11),
                "Relato",
                null,
                List.of(),
                List.of(),
                List.of(foreignTagId)
        );

        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(foreignTagId))).thenReturn(List.of());

        assertThatThrownBy(() -> entryService.create(userId, request))
                .isInstanceOf(TagNotFoundException.class);

        verify(entryRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveBuscarEntradasPaginadasComFiltrosCombinadosEOrdenacaoCronologica() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        LocalDate startDate = LocalDate.of(2026, 12, 1);
        LocalDate endDate = LocalDate.of(2026, 12, 31);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Sonho no mar")
                .entryType(EntryType.DREAM)
                .dreamSubtype(DreamSubtype.RECURRENT)
                .clarityLevel(5)
                .language(EntryLanguage.PT)
                .occurredAt(LocalDate.of(2026, 12, 12))
                .rawNarrative("Ondas silenciosas.")
                .freeAssociations("Sensação de pausa.")
                .createdAt(now)
                .updatedAt(now)
                .build();

        Symbol symbol = Symbol.builder().id(symbolId).userId(userId).categoryId(categoryId).name("Mar").build();
        SymbolCategory category = SymbolCategory.builder().id(categoryId).userId(userId).name("Natureza").build();
        Emotion emotion = Emotion.builder().id(emotionId).userId(userId).name("Calma").colorHex("#64748B").build();
        Tag tag = Tag.builder().id(tagId).userId(userId).name("Água").build();

        EntryFilter filter = new EntryFilter(
                "  ondas silenciosas  ",
                EntryType.DREAM,
                DreamSubtype.RECURRENT,
                EntryLanguage.PT,
                symbolId,
                categoryId,
                emotionId,
                tagId,
                startDate,
                endDate
        );

        EntryFilter normalizedFilter = filter.normalized();
        Pageable requestPageable = PageRequest.of(1, 10, Sort.by(Sort.Direction.ASC, "occurredAt"));
        Pageable expectedPageable = PageRequest.of(
                1,
                10,
                Sort.by(Sort.Direction.ASC, "occurred_at", "created_at")
        );
        Page<Entry> entryPage = new PageImpl<>(List.of(entry), expectedPageable, 11);

        when(entryRepository.searchByUserId(userId, normalizedFilter, expectedPageable)).thenReturn(entryPage);
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, symbolId)));
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, emotionId)));
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, tagId)));
        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(symbolId))).thenReturn(List.of(symbol));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));
        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(emotionId))).thenReturn(List.of(emotion));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId))).thenReturn(List.of(tag));

        PageResponse<EntryResponse> result = entryService.search(userId, filter, requestPageable);

        assertThat(result.content()).hasSize(1);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(10);
        assertThat(result.totalElements()).isEqualTo(11);
        assertThat(result.totalPages()).isEqualTo(2);
        assertThat(result.first()).isFalse();
        assertThat(result.last()).isTrue();
        assertThat(result.content().getFirst().symbols()).extracting(EntrySymbolResponse::name).containsExactly("Mar");
        assertThat(result.content().getFirst().emotions())
                .extracting(EntryEmotionResponse::name)
                .containsExactly("Calma");
        assertThat(result.content().getFirst().tags()).extracting(EntryTagResponse::name).containsExactly("Água");
    }

    @Test
    void deveNormalizarTermoEmBrancoEAplicarOrdenacaoDecrescentePadraoNaBusca() {
        UUID userId = UUID.randomUUID();
        EntryFilter filter = new EntryFilter("   ", null, null, null, null, null, null, null, null, null);
        Pageable expectedPageable = PageRequest.of(
                0,
                20,
                Sort.by(Sort.Direction.DESC, "occurred_at", "created_at")
        );

        when(entryRepository.searchByUserId(userId, EntryFilter.empty(), expectedPageable))
                .thenReturn(Page.empty(expectedPageable));

        PageResponse<EntryResponse> result = entryService.search(userId, filter, Pageable.unpaged());

        assertThat(result.content()).isEmpty();
        assertThat(result.totalElements()).isZero();
        assertThat(result.first()).isTrue();
        assertThat(result.last()).isTrue();
        verify(entryRepository, never()).findSymbolLinksByUserIdAndEntryIds(any(), any());
        verify(entryRepository, never()).findEmotionLinksByUserIdAndEntryIds(any(), any());
        verify(entryRepository, never()).findTagLinksByUserIdAndEntryIds(any(), any());
    }

    @Test
    void deveIsolarBuscaEstritamentePorUserIdEntreContasDiferentes() {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        EntryFilter filter = new EntryFilter("ocean", EntryType.DREAM, null, EntryLanguage.EN, null, null, null, null, null, null);
        Pageable requestPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "occurredAt"));
        Pageable expectedPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "occurred_at", "created_at"));

        Entry entryOfUserA = Entry.builder()
                .id(UUID.randomUUID())
                .userId(userA)
                .title("Ocean crossing")
                .entryType(EntryType.DREAM)
                .language(EntryLanguage.EN)
                .occurredAt(LocalDate.of(2026, 12, 10))
                .rawNarrative("Crossing a dark ocean.")
                .build();

        when(entryRepository.searchByUserId(userA, filter, expectedPageable))
                .thenReturn(new PageImpl<>(List.of(entryOfUserA), expectedPageable, 1));
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userA, List.of(entryOfUserA.getId())))
                .thenReturn(List.of());
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userA, List.of(entryOfUserA.getId())))
                .thenReturn(List.of());
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userA, List.of(entryOfUserA.getId())))
                .thenReturn(List.of());

        when(entryRepository.searchByUserId(userB, filter, expectedPageable))
                .thenReturn(Page.empty(expectedPageable));

        PageResponse<EntryResponse> resultA = entryService.search(userA, filter, requestPageable);
        PageResponse<EntryResponse> resultB = entryService.search(userB, filter, requestPageable);

        assertThat(resultA.content()).hasSize(1);
        assertThat(resultA.content().getFirst().title()).isEqualTo("Ocean crossing");
        assertThat(resultB.content()).isEmpty();
    }

    @Test
    void deveRejeitarIntervaloDeDatasInvalidoNaBusca() {
        UUID userId = UUID.randomUUID();
        EntryFilter filter = new EntryFilter(
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                LocalDate.of(2026, 12, 20),
                LocalDate.of(2026, 12, 10)
        );

        assertThatThrownBy(() -> entryService.search(userId, filter, PageRequest.of(0, 20)))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("startDate", "entry.error.invalidDateRange");

        verify(entryRepository, never()).searchByUserId(any(), any(), any());
    }

    @Test
    void deveRejeitarTamanhoDePaginaAcimaDoLimiteNaBusca() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> entryService.search(userId, EntryFilter.empty(), PageRequest.of(0, 101)))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("size", "pagination.error.invalidSize");

        verify(entryRepository, never()).searchByUserId(any(), any(), any());
    }

    @Test
    void deveImpedirConsultaDeEntradaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();

        when(entryRepository.findByIdAndUserId(entryId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> entryService.getById(otherUserId, entryId))
                .isInstanceOf(EntryNotFoundException.class);
    }

    @Test
    void deveAtualizarEntradaEVinculosDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        LocalDate occurredAt = LocalDate.of(2026, 12, 13);
        OffsetDateTime createdAt = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);
        OffsetDateTime updatedAt = OffsetDateTime.now(ZoneOffset.UTC);

        Entry existing = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Sonho antigo")
                .entryType(EntryType.DREAM)
                .dreamSubtype(DreamSubtype.FRAGMENT)
                .clarityLevel(2)
                .language(EntryLanguage.PT)
                .occurredAt(occurredAt)
                .rawNarrative("Relato inicial")
                .freeAssociations(null)
                .createdAt(createdAt)
                .updatedAt(createdAt)
                .build();

        Entry refreshed = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Reflexão revisada")
                .entryType(EntryType.REFLECTION)
                .dreamSubtype(null)
                .clarityLevel(null)
                .language(EntryLanguage.PT)
                .occurredAt(occurredAt)
                .rawNarrative("Relato revisado")
                .freeAssociations("Associação livre posterior")
                .createdAt(createdAt)
                .updatedAt(updatedAt)
                .build();

        Tag tag = Tag.builder().id(tagId).userId(userId).name("Revisão").build();

        EntryRequest request = new EntryRequest(
                "  Reflexão revisada  ",
                EntryType.REFLECTION,
                null,
                null,
                EntryLanguage.PT,
                occurredAt,
                "  Relato revisado  ",
                "  Associação livre posterior  ",
                List.of(),
                List.of(),
                List.of(tagId)
        );

        when(entryRepository.findByIdAndUserId(entryId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId))).thenReturn(List.of(tag));
        when(entryRepository.updateByIdAndUserId(
                entryId,
                userId,
                "Reflexão revisada",
                "REFLECTION",
                null,
                null,
                "PT",
                occurredAt,
                "Relato revisado",
                "Associação livre posterior"
        )).thenReturn(1);

        EntryResponse response = entryService.update(userId, entryId, request);

        assertThat(response.entryType()).isEqualTo(EntryType.REFLECTION);
        assertThat(response.dreamSubtype()).isNull();
        assertThat(response.clarityLevel()).isNull();
        assertThat(response.rawNarrative()).isEqualTo("Relato revisado");
        assertThat(response.freeAssociations()).isEqualTo("Associação livre posterior");
        assertThat(response.tags()).extracting(EntryTagResponse::name).containsExactly("Revisão");

        verify(entryRepository).deleteEntrySymbolsByEntryIdAndUserId(entryId, userId);
        verify(entryRepository).deleteEntryEmotionsByEntryIdAndUserId(entryId, userId);
        verify(entryRepository).deleteEntryTagsByEntryIdAndUserId(entryId, userId);
        verify(entryRepository).insertEntryTag(entryId, tagId);
    }

    @Test
    void deveImpedirAtualizacaoDeEntradaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        EntryRequest request = new EntryRequest(
                "Tentativa externa",
                EntryType.REFLECTION,
                null,
                null,
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 13),
                "Texto",
                null,
                List.of(),
                List.of(),
                List.of()
        );

        when(entryRepository.findByIdAndUserId(entryId, otherUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> entryService.update(otherUserId, entryId, request))
                .isInstanceOf(EntryNotFoundException.class);

        verify(entryRepository, never()).updateByIdAndUserId(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any()
        );
    }

    @Test
    void deveAtualizarApenasAssociacoesLivresPreservandoRelatoBruto() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        LocalDate occurredAt = LocalDate.of(2026, 12, 13);

        Entry existing = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Sonho preservado")
                .entryType(EntryType.DREAM)
                .dreamSubtype(DreamSubtype.COMMON)
                .clarityLevel(4)
                .language(EntryLanguage.PT)
                .occurredAt(occurredAt)
                .rawNarrative("Relato bruto intocado.")
                .freeAssociations(null)
                .build();

        Entry refreshed = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Sonho preservado")
                .entryType(EntryType.DREAM)
                .dreamSubtype(DreamSubtype.COMMON)
                .clarityLevel(4)
                .language(EntryLanguage.PT)
                .occurredAt(occurredAt)
                .rawNarrative("Relato bruto intocado.")
                .freeAssociations("Notas adicionadas posteriormente.")
                .build();

        when(entryRepository.findByIdAndUserId(entryId, userId))
                .thenReturn(Optional.of(existing))
                .thenReturn(Optional.of(refreshed));
        when(entryRepository.updateFreeAssociationsByIdAndUserId(
                entryId,
                userId,
                "Notas adicionadas posteriormente."
        )).thenReturn(1);
        when(symbolRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());
        when(emotionRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());
        when(tagRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());

        EntryResponse response = entryService.updateFreeAssociations(
                userId,
                entryId,
                new UpdateFreeAssociationsRequest("  Notas adicionadas posteriormente.  ")
        );

        assertThat(response.rawNarrative()).isEqualTo("Relato bruto intocado.");
        assertThat(response.freeAssociations()).isEqualTo("Notas adicionadas posteriormente.");
        verify(entryRepository).updateFreeAssociationsByIdAndUserId(
                entryId,
                userId,
                "Notas adicionadas posteriormente."
        );
    }

    @Test
    void deveImpedirExclusaoDeEntradaDeOutroUsuario() {
        UUID otherUserId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();

        when(entryRepository.deleteByIdAndUserId(entryId, otherUserId)).thenReturn(0);

        assertThatThrownBy(() -> entryService.delete(otherUserId, entryId))
                .isInstanceOf(EntryNotFoundException.class);
    }

    @Test
    void deveExcluirEntradaDoUsuarioAutenticado() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();

        when(entryRepository.deleteByIdAndUserId(entryId, userId)).thenReturn(1);

        entryService.delete(userId, entryId);

        verify(entryRepository).deleteByIdAndUserId(entryId, userId);
    }

    private EntryLinkProjection link(UUID entryId, UUID targetId) {
        return new EntryLinkProjection() {
            @Override
            public UUID getEntryId() {
                return entryId;
            }

            @Override
            public UUID getTargetId() {
                return targetId;
            }
        };
    }
}
