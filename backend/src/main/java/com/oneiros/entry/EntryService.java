package com.oneiros.entry;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.dto.PaginationUtils;
import com.oneiros.common.exception.EmotionNotFoundException;
import com.oneiros.common.exception.EntryNotFoundException;
import com.oneiros.common.exception.EntryVersionConflictException;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EntryService {

    private static final Map<String, List<String>> ALLOWED_SORT_COLUMNS = Map.of(
            "occurredAt", List.of("occurred_at", "created_at"),
            "occurred_at", List.of("occurred_at", "created_at"),
            "createdAt", List.of("created_at"),
            "title", List.of("title")
    );
    private static final List<String> DEFAULT_SORT_COLUMNS = List.of("occurred_at", "created_at");
    private static final Comparator<String> NAME_COMPARATOR = String.CASE_INSENSITIVE_ORDER.thenComparing(
            Comparator.naturalOrder()
    );

    private final EntryRepository entryRepository;
    private final SymbolRepository symbolRepository;
    private final SymbolCategoryRepository symbolCategoryRepository;
    private final EmotionRepository emotionRepository;
    private final TagRepository tagRepository;

    @Transactional(readOnly = true)
    public PageResponse<EntryResponse> search(UUID userId, EntryFilter filter, Pageable pageable) {
        EntryFilter normalizedFilter = (filter != null ? filter : EntryFilter.empty()).normalized();
        validateDateRange(normalizedFilter.startDate(), normalizedFilter.endDate());

        Pageable effectivePageable = PaginationUtils.resolve(
                pageable,
                Sort.Direction.DESC,
                ALLOWED_SORT_COLUMNS,
                DEFAULT_SORT_COLUMNS
        );
        Page<Entry> entryPage = entryRepository.searchByUserId(userId, normalizedFilter, effectivePageable);

        List<Entry> entries = entryPage.getContent();
        if (entries.isEmpty()) {
            return PageResponse.of(List.of(), entryPage);
        }

        List<UUID> entryIds = entries.stream().map(Entry::getId).toList();

        Map<UUID, List<UUID>> symbolIdsByEntry = groupLinks(
                entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, entryIds)
        );
        Map<UUID, List<UUID>> emotionIdsByEntry = groupLinks(
                entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, entryIds)
        );
        Map<UUID, List<UUID>> tagIdsByEntry = groupLinks(
                entryRepository.findTagLinksByUserIdAndEntryIds(userId, entryIds)
        );

        Map<UUID, EntrySymbolResponse> symbolsById = loadSymbolsById(userId, flattenIds(symbolIdsByEntry));
        Map<UUID, EntryEmotionResponse> emotionsById = loadEmotionsById(userId, flattenIds(emotionIdsByEntry));
        Map<UUID, EntryTagResponse> tagsById = loadTagsById(userId, flattenIds(tagIdsByEntry));

        List<EntryResponse> content = entries.stream()
                .map(entry -> EntryResponse.from(
                        entry,
                        resolveItems(symbolIdsByEntry.get(entry.getId()), symbolsById, EntrySymbolResponse::name),
                        resolveItems(emotionIdsByEntry.get(entry.getId()), emotionsById, EntryEmotionResponse::name),
                        resolveItems(tagIdsByEntry.get(entry.getId()), tagsById, EntryTagResponse::name)
                ))
                .toList();

        return PageResponse.of(content, entryPage);
    }

    @Transactional(readOnly = true)
    public EntryResponse getById(UUID userId, UUID id) {
        Entry entry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        return buildSingleResponse(userId, entry);
    }

    @Transactional
    public EntryResponse create(UUID userId, EntryRequest request) {
        validateDreamAttributes(request.entryType(), request.dreamSubtype(), request.clarityLevel());

        Set<UUID> uniqueSymbolIds = normalizeIdList(request.symbolIds());
        Set<UUID> uniqueEmotionIds = normalizeIdList(request.emotionIds());
        Set<UUID> uniqueTagIds = normalizeIdList(request.tagIds());

        List<Symbol> symbols = validateAndFetchSymbols(userId, uniqueSymbolIds);
        List<Emotion> emotions = validateAndFetchEmotions(userId, uniqueEmotionIds);
        List<Tag> tags = validateAndFetchTags(userId, uniqueTagIds);

        EntryStatus entryStatus = request.entryStatus() != null
                ? request.entryStatus()
                : EntryStatus.PUBLISHED;

        Entry entry = Entry.builder()
                .userId(userId)
                .title(normalizeOptionalText(request.title()))
                .entryType(request.entryType())
                .dreamSubtype(request.dreamSubtype())
                .clarityLevel(request.clarityLevel())
                .entryStatus(entryStatus)
                .version(0L)
                .occurredAt(request.occurredAt())
                .rawNarrative(request.rawNarrative().trim())
                .freeAssociations(normalizeOptionalText(request.freeAssociations()))
                .build();

        Entry savedEntry = entryRepository.saveAndFlush(entry);
        persistLinks(savedEntry.getId(), uniqueSymbolIds, uniqueEmotionIds, uniqueTagIds);

        return buildResponseFromLoadedAssociations(userId, savedEntry, symbols, emotions, tags);
    }

    @Transactional
    public EntryResponse update(UUID userId, UUID id, EntryRequest request) {
        Entry existingEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        validateDreamAttributes(request.entryType(), request.dreamSubtype(), request.clarityLevel());

        Set<UUID> uniqueSymbolIds = normalizeIdList(request.symbolIds());
        Set<UUID> uniqueEmotionIds = normalizeIdList(request.emotionIds());
        Set<UUID> uniqueTagIds = normalizeIdList(request.tagIds());

        List<Symbol> symbols = validateAndFetchSymbols(userId, uniqueSymbolIds);
        List<Emotion> emotions = validateAndFetchEmotions(userId, uniqueEmotionIds);
        List<Tag> tags = validateAndFetchTags(userId, uniqueTagIds);

        String normalizedTitle = normalizeOptionalText(request.title());
        String normalizedRawNarrative = request.rawNarrative().trim();
        String normalizedFreeAssociations = normalizeOptionalText(request.freeAssociations());
        EntryStatus targetStatus = request.entryStatus() != null
                ? request.entryStatus()
                : existingEntry.getEntryStatus();
        Long expectedVersion = request.version() != null
                ? request.version()
                : existingEntry.getVersion();

        int updatedRows = entryRepository.updateByIdAndUserId(
                id,
                userId,
                normalizedTitle,
                request.entryType().name(),
                request.dreamSubtype() != null ? request.dreamSubtype().name() : null,
                request.clarityLevel(),
                targetStatus.name(),
                request.occurredAt(),
                normalizedRawNarrative,
                normalizedFreeAssociations,
                expectedVersion
        );

        if (updatedRows == 0) {
            throw new EntryVersionConflictException();
        }

        entryRepository.deleteEntrySymbolsByEntryIdAndUserId(id, userId);
        entryRepository.deleteEntryEmotionsByEntryIdAndUserId(id, userId);
        entryRepository.deleteEntryTagsByEntryIdAndUserId(id, userId);
        persistLinks(id, uniqueSymbolIds, uniqueEmotionIds, uniqueTagIds);

        Entry updatedEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        return buildResponseFromLoadedAssociations(userId, updatedEntry, symbols, emotions, tags);
    }

    @Transactional
    public EntryResponse patch(UUID userId, UUID id, PatchEntryRequest request) {
        Entry existingEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        EntryType targetEntryType = request.entryType() != null
                ? request.entryType()
                : existingEntry.getEntryType();
        DreamSubtype targetDreamSubtype = targetEntryType == EntryType.REFLECTION && request.dreamSubtype() == null
                ? null
                : (request.dreamSubtype() != null ? request.dreamSubtype() : existingEntry.getDreamSubtype());
        Integer targetClarityLevel = targetEntryType == EntryType.REFLECTION && request.clarityLevel() == null
                ? null
                : (request.clarityLevel() != null ? request.clarityLevel() : existingEntry.getClarityLevel());

        validateDreamAttributes(targetEntryType, targetDreamSubtype, targetClarityLevel);

        String targetTitle = request.title() != null
                ? normalizeOptionalText(request.title())
                : existingEntry.getTitle();
        LocalDate targetOccurredAt = request.occurredAt() != null
                ? request.occurredAt()
                : existingEntry.getOccurredAt();

        String targetRawNarrative = existingEntry.getRawNarrative();
        if (request.rawNarrative() != null) {
            String trimmedNarrative = request.rawNarrative().trim();
            if (trimmedNarrative.isEmpty()) {
                throw new FieldValidationException("rawNarrative", "validation.entry.rawNarrative.notBlank");
            }
            targetRawNarrative = trimmedNarrative;
        }

        String targetFreeAssociations = request.freeAssociations() != null
                ? normalizeOptionalText(request.freeAssociations())
                : existingEntry.getFreeAssociations();
        EntryStatus targetStatus = request.entryStatus() != null
                ? request.entryStatus()
                : existingEntry.getEntryStatus();
        Long expectedVersion = request.version() != null
                ? request.version()
                : existingEntry.getVersion();

        Set<UUID> uniqueSymbolIds = request.symbolIds() != null ? normalizeIdList(request.symbolIds()) : null;
        Set<UUID> uniqueEmotionIds = request.emotionIds() != null ? normalizeIdList(request.emotionIds()) : null;
        Set<UUID> uniqueTagIds = request.tagIds() != null ? normalizeIdList(request.tagIds()) : null;

        if (uniqueSymbolIds != null) {
            validateAndFetchSymbols(userId, uniqueSymbolIds);
        }
        if (uniqueEmotionIds != null) {
            validateAndFetchEmotions(userId, uniqueEmotionIds);
        }
        if (uniqueTagIds != null) {
            validateAndFetchTags(userId, uniqueTagIds);
        }

        int updatedRows = entryRepository.updateByIdAndUserId(
                id,
                userId,
                targetTitle,
                targetEntryType.name(),
                targetDreamSubtype != null ? targetDreamSubtype.name() : null,
                targetClarityLevel,
                targetStatus.name(),
                targetOccurredAt,
                targetRawNarrative,
                targetFreeAssociations,
                expectedVersion
        );

        if (updatedRows == 0) {
            throw new EntryVersionConflictException();
        }

        if (uniqueSymbolIds != null) {
            entryRepository.deleteEntrySymbolsByEntryIdAndUserId(id, userId);
            for (UUID symbolId : uniqueSymbolIds) {
                entryRepository.insertEntrySymbol(id, symbolId);
            }
        }
        if (uniqueEmotionIds != null) {
            entryRepository.deleteEntryEmotionsByEntryIdAndUserId(id, userId);
            for (UUID emotionId : uniqueEmotionIds) {
                entryRepository.insertEntryEmotion(id, emotionId);
            }
        }
        if (uniqueTagIds != null) {
            entryRepository.deleteEntryTagsByEntryIdAndUserId(id, userId);
            for (UUID tagId : uniqueTagIds) {
                entryRepository.insertEntryTag(id, tagId);
            }
        }

        Entry updatedEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        return buildSingleResponse(userId, updatedEntry);
    }

    @Transactional
    public EntryResponse updateFreeAssociations(UUID userId, UUID id, UpdateFreeAssociationsRequest request) {
        Entry existingEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        String normalizedFreeAssociations = normalizeOptionalText(request.freeAssociations());
        Long expectedVersion = request.version() != null
                ? request.version()
                : existingEntry.getVersion();

        int updatedRows = entryRepository.updateFreeAssociationsByIdAndUserId(
                id,
                userId,
                normalizedFreeAssociations,
                expectedVersion
        );

        if (updatedRows == 0) {
            throw new EntryVersionConflictException();
        }

        Entry updatedEntry = entryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EntryNotFoundException::new);

        return buildSingleResponse(userId, updatedEntry);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        int deletedRows = entryRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new EntryNotFoundException();
        }
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }

    private void validateDreamAttributes(
            EntryType entryType,
            DreamSubtype dreamSubtype,
            Integer clarityLevel
    ) {
        if (entryType == EntryType.REFLECTION) {
            if (dreamSubtype != null) {
                throw new FieldValidationException("dreamSubtype", "entry.error.dreamSubtypeOnlyForDream");
            }
            if (clarityLevel != null) {
                throw new FieldValidationException("clarityLevel", "entry.error.clarityLevelOnlyForDream");
            }
            return;
        }

        if (clarityLevel != null && (clarityLevel < 1 || clarityLevel > 5)) {
            throw new FieldValidationException("clarityLevel", "entry.error.clarityLevelRange");
        }
    }

    private Set<UUID> normalizeIdList(List<UUID> ids) {
        if (ids == null || ids.isEmpty()) {
            return Set.of();
        }
        return new LinkedHashSet<>(ids);
    }

    private List<Symbol> validateAndFetchSymbols(UUID userId, Set<UUID> symbolIds) {
        if (symbolIds.isEmpty()) {
            return List.of();
        }
        List<Symbol> found = symbolRepository.findAllByUserIdAndIdIn(userId, symbolIds);
        if (found.size() != symbolIds.size()) {
            throw new SymbolNotFoundException();
        }
        return found;
    }

    private List<Emotion> validateAndFetchEmotions(UUID userId, Set<UUID> emotionIds) {
        if (emotionIds.isEmpty()) {
            return List.of();
        }
        List<Emotion> found = emotionRepository.findAllByUserIdAndIdIn(userId, emotionIds);
        if (found.size() != emotionIds.size()) {
            throw new EmotionNotFoundException();
        }
        return found;
    }

    private List<Tag> validateAndFetchTags(UUID userId, Set<UUID> tagIds) {
        if (tagIds.isEmpty()) {
            return List.of();
        }
        List<Tag> found = tagRepository.findAllByUserIdAndIdIn(userId, tagIds);
        if (found.size() != tagIds.size()) {
            throw new TagNotFoundException();
        }
        return found;
    }

    private void persistLinks(
            UUID entryId,
            Set<UUID> symbolIds,
            Set<UUID> emotionIds,
            Set<UUID> tagIds
    ) {
        for (UUID symbolId : symbolIds) {
            entryRepository.insertEntrySymbol(entryId, symbolId);
        }
        for (UUID emotionId : emotionIds) {
            entryRepository.insertEntryEmotion(entryId, emotionId);
        }
        for (UUID tagId : tagIds) {
            entryRepository.insertEntryTag(entryId, tagId);
        }
    }

    private EntryResponse buildSingleResponse(UUID userId, Entry entry) {
        List<Symbol> symbols = symbolRepository.findAllByEntryIdAndUserId(entry.getId(), userId);
        List<Emotion> emotions = emotionRepository.findAllByEntryIdAndUserId(entry.getId(), userId);
        List<Tag> tags = tagRepository.findAllByEntryIdAndUserId(entry.getId(), userId);

        return buildResponseFromLoadedAssociations(userId, entry, symbols, emotions, tags);
    }

    private EntryResponse buildResponseFromLoadedAssociations(
            UUID userId,
            Entry entry,
            List<Symbol> symbols,
            List<Emotion> emotions,
            List<Tag> tags
    ) {
        Map<UUID, String> categoryNamesById = symbols.isEmpty()
                ? Map.of()
                : symbolCategoryRepository.findAllByUserId(userId)
                        .stream()
                        .collect(Collectors.toMap(SymbolCategory::getId, SymbolCategory::getName));

        List<EntrySymbolResponse> symbolResponses = symbols.stream()
                .map(symbol -> EntrySymbolResponse.from(symbol, categoryNamesById.get(symbol.getCategoryId())))
                .sorted(Comparator.comparing(EntrySymbolResponse::name, NAME_COMPARATOR))
                .toList();

        List<EntryEmotionResponse> emotionResponses = emotions.stream()
                .map(EntryEmotionResponse::from)
                .sorted(Comparator.comparing(EntryEmotionResponse::name, NAME_COMPARATOR))
                .toList();

        List<EntryTagResponse> tagResponses = tags.stream()
                .map(EntryTagResponse::from)
                .sorted(Comparator.comparing(EntryTagResponse::name, NAME_COMPARATOR))
                .toList();

        return EntryResponse.from(entry, symbolResponses, emotionResponses, tagResponses);
    }

    private Map<UUID, List<UUID>> groupLinks(List<EntryLinkProjection> links) {
        Map<UUID, List<UUID>> grouped = new HashMap<>();
        for (EntryLinkProjection link : links) {
            grouped.computeIfAbsent(link.getEntryId(), ignored -> new ArrayList<>()).add(link.getTargetId());
        }
        return grouped;
    }

    private Set<UUID> flattenIds(Map<UUID, List<UUID>> linksByEntry) {
        Set<UUID> allIds = new LinkedHashSet<>();
        for (List<UUID> ids : linksByEntry.values()) {
            allIds.addAll(ids);
        }
        return allIds;
    }

    private Map<UUID, EntrySymbolResponse> loadSymbolsById(UUID userId, Set<UUID> symbolIds) {
        if (symbolIds.isEmpty()) {
            return Map.of();
        }
        List<Symbol> symbols = symbolRepository.findAllByUserIdAndIdIn(userId, symbolIds);
        Map<UUID, String> categoryNamesById = symbolCategoryRepository.findAllByUserId(userId)
                .stream()
                .collect(Collectors.toMap(SymbolCategory::getId, SymbolCategory::getName));

        return symbols.stream()
                .map(symbol -> EntrySymbolResponse.from(symbol, categoryNamesById.get(symbol.getCategoryId())))
                .collect(Collectors.toMap(EntrySymbolResponse::id, Function.identity()));
    }

    private Map<UUID, EntryEmotionResponse> loadEmotionsById(UUID userId, Set<UUID> emotionIds) {
        if (emotionIds.isEmpty()) {
            return Map.of();
        }
        return emotionRepository.findAllByUserIdAndIdIn(userId, emotionIds)
                .stream()
                .map(EntryEmotionResponse::from)
                .collect(Collectors.toMap(EntryEmotionResponse::id, Function.identity()));
    }

    private Map<UUID, EntryTagResponse> loadTagsById(UUID userId, Set<UUID> tagIds) {
        if (tagIds.isEmpty()) {
            return Map.of();
        }
        return tagRepository.findAllByUserIdAndIdIn(userId, tagIds)
                .stream()
                .map(EntryTagResponse::from)
                .collect(Collectors.toMap(EntryTagResponse::id, Function.identity()));
    }

    private <T> List<T> resolveItems(
            List<UUID> ids,
            Map<UUID, T> itemsById,
            Function<T, String> nameExtractor
    ) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return ids.stream()
                .map(itemsById::get)
                .filter(Objects::nonNull)
                .sorted(Comparator.comparing(nameExtractor, NAME_COMPARATOR))
                .toList();
    }

    private String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
