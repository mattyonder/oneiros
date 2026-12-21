package com.oneiros.export;

import com.oneiros.common.exception.EntryNotFoundException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.UserNotFoundException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryFilter;
import com.oneiros.entry.EntryLinkProjection;
import com.oneiros.entry.EntryRepository;
import com.oneiros.recalllog.RecallLog;
import com.oneiros.recalllog.RecallLogRepository;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbol.SymbolRepository;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.symbolcategory.SymbolCategoryRepository;
import com.oneiros.tag.Tag;
import com.oneiros.tag.TagRepository;
import com.oneiros.user.User;
import com.oneiros.user.UserRepository;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ExportService {

    public static final String BACKUP_SCHEMA_VERSION = "2.0";
    public static final String BACKUP_SOURCE = "oneiros";
    public static final int DOSSIER_RANKING_LIMIT = 8;
    public static final MediaType MARKDOWN_MEDIA_TYPE = new MediaType("text", "markdown", StandardCharsets.UTF_8);
    public static final MediaType ZIP_MEDIA_TYPE = MediaType.parseMediaType("application/zip");

    private static final Comparator<String> NAME_COMPARATOR = String.CASE_INSENSITIVE_ORDER.thenComparing(
            Comparator.naturalOrder()
    );

    private final EntryRepository entryRepository;
    private final SymbolRepository symbolRepository;
    private final SymbolCategoryRepository symbolCategoryRepository;
    private final EmotionRepository emotionRepository;
    private final TagRepository tagRepository;
    private final RecallLogRepository recallLogRepository;
    private final UserRepository userRepository;
    private final DossierExportRepository dossierExportRepository;
    private final MarkdownExportFormatter markdownExportFormatter;
    private final DossierPdfGenerator dossierPdfGenerator;

    @Transactional(readOnly = true)
    public ExportedFile exportEntryMarkdown(UUID userId, UUID entryId, Locale locale) {
        Entry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(EntryNotFoundException::new);

        List<Symbol> symbols = symbolRepository.findAllByEntryIdAndUserId(entryId, userId);
        List<Emotion> emotions = emotionRepository.findAllByEntryIdAndUserId(entryId, userId);
        List<Tag> tags = tagRepository.findAllByEntryIdAndUserId(entryId, userId);
        Map<UUID, SymbolCategory> categoriesById = loadCategoriesById(userId);

        String markdown = markdownExportFormatter.formatEntryMarkdown(
                entry,
                symbols,
                categoriesById,
                emotions,
                tags,
                locale
        );
        String filename = markdownExportFormatter.buildSingleEntryFilename(entry, locale);
        return new ExportedFile(filename, MARKDOWN_MEDIA_TYPE, markdown.getBytes(StandardCharsets.UTF_8));
    }

    @Transactional(readOnly = true)
    public ExportedFile exportEntriesMarkdownZip(UUID userId, ExportEntriesFilter filter, Locale locale) {
        EntryFilter normalizedFilter = (filter != null ? filter : ExportEntriesFilter.empty()).toEntryFilter();
        validateDateRange(normalizedFilter.startDate(), normalizedFilter.endDate());

        List<Entry> entries = entryRepository.findAllByUserIdAndFilter(userId, normalizedFilter);
        byte[] zipBytes = buildMarkdownZip(userId, entries, locale);
        String filename = "oneiros-obsidian-" + LocalDate.now(ZoneOffset.UTC) + ".zip";
        return new ExportedFile(filename, ZIP_MEDIA_TYPE, zipBytes);
    }

    @Transactional(readOnly = true)
    public JsonBackupResponse exportBackupJson(UUID userId) {
        User user = userRepository.findProfileById(userId)
                .orElseThrow(UserNotFoundException::new);

        List<SymbolCategory> categories = symbolCategoryRepository.findAllByUserId(userId);
        List<Symbol> symbols = symbolRepository.findAllByUserId(userId);
        List<Emotion> emotions = emotionRepository.findAllByUserId(userId);
        List<Tag> tags = tagRepository.findAllByUserId(userId);
        List<Entry> entries = entryRepository.findAllByUserIdAndFilter(userId, EntryFilter.empty());
        List<RecallLog> recallLogs = recallLogRepository.findAllByUserId(userId);

        Map<UUID, List<UUID>> symbolIdsByEntry = Map.of();
        Map<UUID, List<UUID>> emotionIdsByEntry = Map.of();
        Map<UUID, List<UUID>> tagIdsByEntry = Map.of();

        if (!entries.isEmpty()) {
            List<UUID> entryIds = entries.stream().map(Entry::getId).toList();
            symbolIdsByEntry = groupLinks(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, entryIds));
            emotionIdsByEntry = groupLinks(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, entryIds));
            tagIdsByEntry = groupLinks(entryRepository.findTagLinksByUserIdAndEntryIds(userId, entryIds));
        }

        Map<UUID, List<UUID>> finalSymbolIdsByEntry = symbolIdsByEntry;
        Map<UUID, List<UUID>> finalEmotionIdsByEntry = emotionIdsByEntry;
        Map<UUID, List<UUID>> finalTagIdsByEntry = tagIdsByEntry;

        List<JsonBackupResponse.BackupEntry> backupEntries = entries.stream()
                .map(entry -> JsonBackupResponse.BackupEntry.from(
                        entry,
                        finalSymbolIdsByEntry.getOrDefault(entry.getId(), List.of()),
                        finalEmotionIdsByEntry.getOrDefault(entry.getId(), List.of()),
                        finalTagIdsByEntry.getOrDefault(entry.getId(), List.of())
                ))
                .toList();

        return new JsonBackupResponse(
                BACKUP_SCHEMA_VERSION,
                OffsetDateTime.now(ZoneOffset.UTC),
                BACKUP_SOURCE,
                JsonBackupResponse.BackupUser.from(user),
                categories.stream().map(JsonBackupResponse.BackupSymbolCategory::from).toList(),
                symbols.stream().map(JsonBackupResponse.BackupSymbol::from).toList(),
                emotions.stream().map(JsonBackupResponse.BackupEmotion::from).toList(),
                tags.stream().map(JsonBackupResponse.BackupTag::from).toList(),
                backupEntries,
                recallLogs.stream().map(JsonBackupResponse.BackupRecallLog::from).toList()
        );
    }

    @Transactional(readOnly = true)
    public ExportedFile exportDossierPdf(UUID userId, DossierExportFilter filter, Locale locale) {
        DossierExportFilter effectiveFilter = filter != null ? filter : DossierExportFilter.empty();
        validateDateRange(effectiveFilter.startDate(), effectiveFilter.endDate());

        User user = userRepository.findProfileById(userId)
                .orElseThrow(UserNotFoundException::new);

        List<Entry> entries = dossierExportRepository.findChronologicalEntries(userId, effectiveFilter);
        DossierMetricsProjection metrics = dossierExportRepository.findPeriodMetrics(userId, effectiveFilter);
        List<DossierSubtypeCountProjection> dreamSubtypes = dossierExportRepository.findDreamSubtypeDistribution(
                userId,
                effectiveFilter
        );
        long recallLogsCount = dossierExportRepository.countRecallLogsInPeriod(
                userId,
                effectiveFilter.startDate(),
                effectiveFilter.endDate()
        );
        List<DossierRankingProjection> topSymbols = dossierExportRepository.findTopSymbols(
                userId,
                effectiveFilter,
                DOSSIER_RANKING_LIMIT
        );
        List<DossierRankingProjection> topEmotions = dossierExportRepository.findTopEmotions(
                userId,
                effectiveFilter,
                DOSSIER_RANKING_LIMIT
        );
        List<DossierRankingProjection> topTags = dossierExportRepository.findTopTags(
                userId,
                effectiveFilter,
                DOSSIER_RANKING_LIMIT
        );

        List<DossierDocumentData.DossierEntryItem> dossierEntries = buildDossierEntryItems(userId, entries);
        LocalDate generatedDate = LocalDate.now(ZoneOffset.UTC);

        DossierDocumentData documentData = DossierDocumentData.builder()
                .userName(user.getName())
                .generatedDate(generatedDate)
                .filter(effectiveFilter)
                .totalEntries(metrics != null ? metrics.getTotalEntries() : 0L)
                .dreamCount(metrics != null ? metrics.getDreamCount() : 0L)
                .reflectionCount(metrics != null ? metrics.getReflectionCount() : 0L)
                .draftCount(metrics != null ? metrics.getDraftCount() : 0L)
                .recallLogsCount(recallLogsCount)
                .averageDreamClarity(metrics != null ? metrics.getAverageDreamClarity() : null)
                .firstOccurredAt(metrics != null ? metrics.getFirstOccurredAt() : null)
                .lastOccurredAt(metrics != null ? metrics.getLastOccurredAt() : null)
                .dreamSubtypes(dreamSubtypes)
                .topSymbols(topSymbols)
                .topEmotions(topEmotions)
                .topTags(topTags)
                .entries(dossierEntries)
                .build();

        byte[] pdfBytes = dossierPdfGenerator.generate(documentData, locale);
        String filename = dossierPdfGenerator.buildFilename(generatedDate, locale);
        return new ExportedFile(filename, MediaType.APPLICATION_PDF, pdfBytes);
    }

    private List<DossierDocumentData.DossierEntryItem> buildDossierEntryItems(UUID userId, List<Entry> entries) {
        if (entries.isEmpty()) {
            return List.of();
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

        Set<UUID> referencedSymbolIds = flattenIds(symbolIdsByEntry);
        Set<UUID> referencedEmotionIds = flattenIds(emotionIdsByEntry);
        Set<UUID> referencedTagIds = flattenIds(tagIdsByEntry);

        Map<UUID, Symbol> symbolsById = referencedSymbolIds.isEmpty()
                ? Map.of()
                : symbolRepository.findAllByUserIdAndIdIn(userId, referencedSymbolIds)
                        .stream()
                        .collect(Collectors.toMap(Symbol::getId, Function.identity()));
        Map<UUID, SymbolCategory> categoriesById = referencedSymbolIds.isEmpty()
                ? Map.of()
                : loadCategoriesById(userId);
        Map<UUID, Emotion> emotionsById = referencedEmotionIds.isEmpty()
                ? Map.of()
                : emotionRepository.findAllByUserIdAndIdIn(userId, referencedEmotionIds)
                        .stream()
                        .collect(Collectors.toMap(Emotion::getId, Function.identity()));
        Map<UUID, Tag> tagsById = referencedTagIds.isEmpty()
                ? Map.of()
                : tagRepository.findAllByUserIdAndIdIn(userId, referencedTagIds)
                        .stream()
                        .collect(Collectors.toMap(Tag::getId, Function.identity()));

        return entries.stream()
                .map(entry -> DossierDocumentData.DossierEntryItem.builder()
                        .entry(entry)
                        .symbols(resolveItems(symbolIdsByEntry.get(entry.getId()), symbolsById, Symbol::getName))
                        .categoriesById(categoriesById)
                        .emotions(resolveItems(emotionIdsByEntry.get(entry.getId()), emotionsById, Emotion::getName))
                        .tags(resolveItems(tagIdsByEntry.get(entry.getId()), tagsById, Tag::getName))
                        .build())
                .toList();
    }

    private byte[] buildMarkdownZip(UUID userId, List<Entry> entries, Locale locale) {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(outputStream, StandardCharsets.UTF_8)) {
            if (entries.isEmpty()) {
                writeZipEntry(zip, "README.md", markdownExportFormatter.formatEmptyZipReadme(locale));
                zip.finish();
                return outputStream.toByteArray();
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

            Set<UUID> referencedSymbolIds = flattenIds(symbolIdsByEntry);
            Set<UUID> referencedEmotionIds = flattenIds(emotionIdsByEntry);
            Set<UUID> referencedTagIds = flattenIds(tagIdsByEntry);

            Map<UUID, Symbol> symbolsById = referencedSymbolIds.isEmpty()
                    ? Map.of()
                    : symbolRepository.findAllByUserIdAndIdIn(userId, referencedSymbolIds)
                            .stream()
                            .collect(Collectors.toMap(Symbol::getId, Function.identity()));
            Map<UUID, SymbolCategory> categoriesById = referencedSymbolIds.isEmpty()
                    ? Map.of()
                    : loadCategoriesById(userId);
            Map<UUID, Emotion> emotionsById = referencedEmotionIds.isEmpty()
                    ? Map.of()
                    : emotionRepository.findAllByUserIdAndIdIn(userId, referencedEmotionIds)
                            .stream()
                            .collect(Collectors.toMap(Emotion::getId, Function.identity()));
            Map<UUID, Tag> tagsById = referencedTagIds.isEmpty()
                    ? Map.of()
                    : tagRepository.findAllByUserIdAndIdIn(userId, referencedTagIds)
                            .stream()
                            .collect(Collectors.toMap(Tag::getId, Function.identity()));

            Set<String> usedEntryPaths = new HashSet<>();
            Map<UUID, Symbol> uniqueReferencedSymbols = new LinkedHashMap<>();

            for (Entry entry : entries) {
                List<Symbol> entrySymbols = resolveItems(symbolIdsByEntry.get(entry.getId()), symbolsById, Symbol::getName);
                List<Emotion> entryEmotions = resolveItems(emotionIdsByEntry.get(entry.getId()), emotionsById, Emotion::getName);
                List<Tag> entryTags = resolveItems(tagIdsByEntry.get(entry.getId()), tagsById, Tag::getName);

                for (Symbol symbol : entrySymbols) {
                    uniqueReferencedSymbols.putIfAbsent(symbol.getId(), symbol);
                }

                String entryPath = markdownExportFormatter.buildBatchEntryPath(entry, locale, usedEntryPaths);
                String entryMarkdown = markdownExportFormatter.formatEntryMarkdown(
                        entry,
                        entrySymbols,
                        categoriesById,
                        entryEmotions,
                        entryTags,
                        locale
                );
                writeZipEntry(zip, entryPath, entryMarkdown);
            }

            Set<String> usedSymbolPaths = new HashSet<>();
            List<Symbol> sortedSymbols = uniqueReferencedSymbols.values().stream()
                    .sorted(Comparator.comparing(Symbol::getName, NAME_COMPARATOR))
                    .toList();
            for (Symbol symbol : sortedSymbols) {
                String symbolPath = markdownExportFormatter.buildSymbolNotePath(symbol, usedSymbolPaths);
                SymbolCategory category = symbol.getCategoryId() != null
                        ? categoriesById.get(symbol.getCategoryId())
                        : null;
                String symbolMarkdown = markdownExportFormatter.formatSymbolNoteMarkdown(symbol, category, locale);
                writeZipEntry(zip, symbolPath, symbolMarkdown);
            }

            zip.finish();
            return outputStream.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private void writeZipEntry(ZipOutputStream zip, String entryPath, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(entryPath));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private Map<UUID, SymbolCategory> loadCategoriesById(UUID userId) {
        return symbolCategoryRepository.findAllByUserId(userId)
                .stream()
                .collect(Collectors.toMap(SymbolCategory::getId, Function.identity()));
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }

    private Map<UUID, List<UUID>> groupLinks(List<EntryLinkProjection> links) {
        Map<UUID, List<UUID>> grouped = new HashMap<>();
        for (EntryLinkProjection link : links) {
            grouped.computeIfAbsent(link.getEntryId(), key -> new ArrayList<>()).add(link.getTargetId());
        }
        return grouped;
    }

    private Set<UUID> flattenIds(Map<UUID, List<UUID>> idsByEntry) {
        Set<UUID> allIds = new LinkedHashSet<>();
        for (List<UUID> ids : idsByEntry.values()) {
            allIds.addAll(ids);
        }
        return allIds;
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
}
