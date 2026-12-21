package com.oneiros.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.EntryNotFoundException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.UserNotFoundException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryFilter;
import com.oneiros.entry.EntryLinkProjection;
import com.oneiros.entry.EntryRepository;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import com.oneiros.recalllog.RecallLog;
import com.oneiros.recalllog.RecallLogRepository;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbol.SymbolRepository;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.symbolcategory.SymbolCategoryRepository;
import com.oneiros.tag.Tag;
import com.oneiros.tag.TagRepository;
import com.oneiros.user.ThemePreference;
import com.oneiros.user.User;
import com.oneiros.user.UserRepository;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.lang.reflect.RecordComponent;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(MockitoExtension.class)
class ExportServiceTest {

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

    @Mock
    private RecallLogRepository recallLogRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DossierExportRepository dossierExportRepository;

    private MarkdownExportFormatter markdownExportFormatter;
    private DossierPdfGenerator dossierPdfGenerator;
    private ExportService exportService;

    @BeforeEach
    void setUp() {
        markdownExportFormatter = new MarkdownExportFormatter();
        dossierPdfGenerator = new DossierPdfGenerator();
        exportService = new ExportService(
                entryRepository,
                symbolRepository,
                symbolCategoryRepository,
                emotionRepository,
                tagRepository,
                recallLogRepository,
                userRepository,
                dossierExportRepository,
                markdownExportFormatter,
                dossierPdfGenerator
        );
    }

    @Test
    void exportEntryMarkdownShouldEscapeYamlSeparateSectionsAndFormatWikilinksInPortuguese() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 14, 8, 30, 0, 0, ZoneOffset.UTC);

        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Porta: \"azul\" \\ noite\nsegunda linha")
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.PUBLISHED)
                .dreamSubtype(DreamSubtype.LUCID)
                .clarityLevel(5)
                .occurredAt(LocalDate.of(2026, 12, 14))
                .rawNarrative("Caminhava em um corredor silencioso diante de uma porta azul.")
                .freeAssociations("Lembrou a casa antiga da infância.")
                .version(2L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Arquitetura")
                .createdAt(timestamp)
                .build();
        Symbol symbol = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(categoryId)
                .name("Porta Azul")
                .personalNotes("Sempre surge antes de mudanças.")
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        Emotion emotion = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Curiosidade: intensa")
                .colorHex("#F4A16D")
                .quadrant(EmotionQuadrant.HIGH_ENERGY_POSITIVE)
                .glyph("sun")
                .createdAt(timestamp)
                .build();
        Tag tag = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Noite Chuvosa!")
                .createdAt(timestamp)
                .build();

        when(entryRepository.findByIdAndUserId(entryId, userId)).thenReturn(Optional.of(entry));
        when(symbolRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of(symbol));
        when(emotionRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of(emotion));
        when(tagRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of(tag));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));

        ExportedFile file = exportService.exportEntryMarkdown(userId, entryId, Locale.forLanguageTag("pt-BR"));
        String markdown = new String(file.content(), StandardCharsets.UTF_8);

        assertThat(file.filename()).isEqualTo("2026-12-14-porta-azul-noite-segunda-linha.md");
        assertThat(file.mediaType()).isEqualTo(ExportService.MARKDOWN_MEDIA_TYPE);
        assertThat(markdown)
                .contains("id: \"" + entryId + "\"")
                .contains("title: \"Porta: \\\"azul\\\" \\\\ noite\\nsegunda linha\"")
                .contains("type: \"DREAM\"")
                .contains("status: \"PUBLISHED\"")
                .contains("subtype: \"LUCID\"")
                .contains("clarity: 5")
                .contains("occurred_at: \"2026-12-14\"")
                .contains("emotions:\n  - \"Curiosidade: intensa\"")
                .contains("symbols:\n  - \"Porta Azul\"")
                .contains("tags:\n  - noite-chuvosa")
                .contains("## Relato Descritivo\n\nCaminhava em um corredor silencioso diante de uma porta azul.")
                .contains("---\n\n## Associações Livres\n\nLembrou a casa antiga da infância.")
                .contains("## Conexões")
                .contains("- [[Porta Azul]] (Arquitetura)")
                .contains("- Curiosidade: intensa (#F4A16D, HIGH_ENERGY_POSITIVE, sun)")
                .contains("- #noite-chuvosa");
    }

    @Test
    void exportEntryMarkdownShouldHandleNullTitleAndLocalizeInEnglish() {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 15, 7, 0, 0, 0, ZoneOffset.UTC);

        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title(null)
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.DRAFT)
                .occurredAt(LocalDate.of(2026, 12, 15))
                .rawNarrative("Woke up remembering lanterns floating above water.")
                .freeAssociations("   ")
                .version(0L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        when(entryRepository.findByIdAndUserId(entryId, userId)).thenReturn(Optional.of(entry));
        when(symbolRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());
        when(emotionRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());
        when(tagRepository.findAllByEntryIdAndUserId(entryId, userId)).thenReturn(List.of());
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of());

        ExportedFile englishFile = exportService.exportEntryMarkdown(userId, entryId, Locale.US);
        String englishMarkdown = new String(englishFile.content(), StandardCharsets.UTF_8);

        assertThat(englishFile.filename()).isEqualTo("2026-12-15-untitled-dream.md");
        assertThat(englishMarkdown)
                .contains("title: \"Untitled dream\"")
                .contains("status: \"DRAFT\"")
                .contains("# Untitled dream")
                .contains("## Descriptive Narrative")
                .doesNotContain("## Free Associations")
                .doesNotContain("subtype:")
                .doesNotContain("clarity:");

        ExportedFile portugueseFile = exportService.exportEntryMarkdown(userId, entryId, Locale.forLanguageTag("pt-BR"));
        assertThat(portugueseFile.filename()).isEqualTo("2026-12-15-sonho-sem-titulo.md");
    }

    @Test
    void exportEntryMarkdownShouldThrowNotFoundWhenEntryBelongsToAnotherUserOrDoesNotExist() {
        UUID userId = UUID.randomUUID();
        UUID foreignEntryId = UUID.randomUUID();

        when(entryRepository.findByIdAndUserId(foreignEntryId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> exportService.exportEntryMarkdown(userId, foreignEntryId, Locale.US))
                .isInstanceOf(EntryNotFoundException.class);
    }

    @Test
    void exportEntriesMarkdownZipShouldForwardFiltersBuildEntriesAndDeduplicateSymbolNotesWithoutCollision()
            throws IOException {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbol1Id = UUID.fromString("11111111-1111-1111-1111-111111111111");
        UUID symbol2Id = UUID.fromString("22222222-2222-2222-2222-222222222222");
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        UUID entry1Id = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
        UUID entry2Id = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 16, 9, 0, 0, 0, ZoneOffset.UTC);

        Entry entry1 = Entry.builder()
                .id(entry1Id)
                .userId(userId)
                .title(null)
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.DRAFT)
                .occurredAt(LocalDate.of(2026, 12, 16))
                .rawNarrative("Primeiro relato com sol e lua.")
                .version(0L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        Entry entry2 = Entry.builder()
                .id(entry2Id)
                .userId(userId)
                .title(null)
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.DRAFT)
                .occurredAt(LocalDate.of(2026, 12, 16))
                .rawNarrative("Segundo relato na mesma data.")
                .version(1L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Astros")
                .createdAt(timestamp)
                .build();
        Symbol symbol1 = Symbol.builder()
                .id(symbol1Id)
                .userId(userId)
                .categoryId(categoryId)
                .name("Sol/Lua")
                .personalNotes("Dualidade de luz.")
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        Symbol symbol2 = Symbol.builder()
                .id(symbol2Id)
                .userId(userId)
                .categoryId(categoryId)
                .name("Sol:Lua")
                .personalNotes("Nota do segundo símbolo com nome sanitizado igual.")
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        Emotion emotion = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Serenidade")
                .colorHex("#67C9B1")
                .quadrant(EmotionQuadrant.LOW_ENERGY_POSITIVE)
                .glyph("circle")
                .createdAt(timestamp)
                .build();
        Tag tag = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Liminar")
                .createdAt(timestamp)
                .build();

        ExportEntriesFilter filter = new ExportEntriesFilter(
                "  sol  ",
                null,
                EntryType.DREAM,
                EntryStatus.DRAFT,
                null,
                DreamSubtype.FRAGMENT,
                symbol1Id,
                categoryId,
                emotionId,
                tagId,
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31)
        );

        when(entryRepository.findAllByUserIdAndFilter(eq(userId), any(EntryFilter.class)))
                .thenReturn(List.of(entry1, entry2));
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(
                        link(entry1Id, symbol1Id),
                        link(entry1Id, symbol2Id),
                        link(entry2Id, symbol1Id)
                ));
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(link(entry1Id, emotionId)));
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(link(entry2Id, tagId)));
        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(symbol1Id, symbol2Id)))
                .thenReturn(List.of(symbol1, symbol2));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));
        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(emotionId))).thenReturn(List.of(emotion));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId))).thenReturn(List.of(tag));

        ExportedFile file = exportService.exportEntriesMarkdownZip(userId, filter, Locale.forLanguageTag("pt-BR"));

        ArgumentCaptor<EntryFilter> filterCaptor = ArgumentCaptor.forClass(EntryFilter.class);
        verify(entryRepository).findAllByUserIdAndFilter(eq(userId), filterCaptor.capture());
        EntryFilter passedFilter = filterCaptor.getValue();
        assertThat(passedFilter.query()).isEqualTo("sol");
        assertThat(passedFilter.entryType()).isEqualTo(EntryType.DREAM);
        assertThat(passedFilter.status()).isEqualTo(EntryStatus.DRAFT);
        assertThat(passedFilter.dreamSubtype()).isEqualTo(DreamSubtype.FRAGMENT);
        assertThat(passedFilter.symbolId()).isEqualTo(symbol1Id);
        assertThat(passedFilter.categoryId()).isEqualTo(categoryId);
        assertThat(passedFilter.emotionId()).isEqualTo(emotionId);
        assertThat(passedFilter.tagId()).isEqualTo(tagId);
        assertThat(passedFilter.startDate()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(passedFilter.endDate()).isEqualTo(LocalDate.of(2026, 12, 31));

        assertThat(file.filename()).matches("oneiros-obsidian-\\d{4}-\\d{2}-\\d{2}\\.zip");
        assertThat(file.mediaType()).isEqualTo(ExportService.ZIP_MEDIA_TYPE);

        Map<String, String> zipContents = readZip(file.content());
        assertThat(zipContents.keySet()).containsExactlyInAnyOrder(
                "entries/2026-12-16-sonho-sem-titulo-aaaaaaaa.md",
                "entries/2026-12-16-sonho-sem-titulo-bbbbbbbb.md",
                "symbols/Sol Lua.md",
                "symbols/Sol Lua-22222222.md"
        );
        assertThat(zipContents.get("entries/2026-12-16-sonho-sem-titulo-aaaaaaaa.md"))
                .contains("Primeiro relato com sol e lua.")
                .contains("[[Sol/Lua]] (Astros)")
                .contains("Serenidade");
        assertThat(zipContents.get("symbols/Sol Lua.md"))
                .contains("category: \"Astros\"")
                .contains("## Notas Pessoais")
                .contains("Dualidade de luz.");
        assertThat(zipContents.get("symbols/Sol Lua-22222222.md"))
                .contains("Nota do segundo símbolo com nome sanitizado igual.");
    }

    @Test
    void exportEntriesMarkdownZipShouldReturnValidZipWithLocalizedReadmeWhenEmpty() throws IOException {
        UUID userId = UUID.randomUUID();
        when(entryRepository.findAllByUserIdAndFilter(eq(userId), any(EntryFilter.class))).thenReturn(List.of());

        ExportedFile ptZip = exportService.exportEntriesMarkdownZip(
                userId,
                ExportEntriesFilter.empty(),
                Locale.forLanguageTag("pt-BR")
        );
        Map<String, String> ptContents = readZip(ptZip.content());
        assertThat(ptContents).containsOnlyKeys("README.md");
        assertThat(ptContents.get("README.md")).contains("Nenhuma entrada correspondeu aos filtros ativos");

        ExportedFile enZip = exportService.exportEntriesMarkdownZip(userId, ExportEntriesFilter.empty(), Locale.US);
        Map<String, String> enContents = readZip(enZip.content());
        assertThat(enContents).containsOnlyKeys("README.md");
        assertThat(enContents.get("README.md")).contains("No entries matched the active filters");
    }

    @Test
    void exportEntriesMarkdownZipShouldRejectInvertedDateRange() {
        UUID userId = UUID.randomUUID();
        ExportEntriesFilter invalidFilter = new ExportEntriesFilter(
                null,
                null,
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

        assertThatThrownBy(() -> exportService.exportEntriesMarkdownZip(userId, invalidFilter, Locale.US))
                .isInstanceOf(FieldValidationException.class);
    }

    @Test
    void exportBackupJsonShouldExportAllCollectionsAndNeverExposePasswordHashOrRefreshTokens() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID recallLogId = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 18, 10, 0, 0, 0, ZoneOffset.UTC);

        User user = User.builder()
                .id(userId)
                .name("Mateus")
                .email("mateus@oneiros.dev")
                .passwordHash("$2a$10$superSecretBcryptHashShouldNeverLeak")
                .preferredLanguage("pt-BR")
                .preferredTheme(ThemePreference.LIMINAR)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        SymbolCategory category = SymbolCategory.builder()
                .id(categoryId)
                .userId(userId)
                .name("Natureza")
                .description("Elementos naturais")
                .createdAt(timestamp)
                .build();
        Symbol symbol = Symbol.builder()
                .id(symbolId)
                .userId(userId)
                .categoryId(categoryId)
                .name("Oceano")
                .personalNotes("Mar calmo")
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        Emotion emotion = Emotion.builder()
                .id(emotionId)
                .userId(userId)
                .name("Serenidade")
                .colorHex("#67C9B1")
                .quadrant(EmotionQuadrant.LOW_ENERGY_POSITIVE)
                .glyph("circle")
                .createdAt(timestamp)
                .build();
        Tag tag = Tag.builder()
                .id(tagId)
                .userId(userId)
                .name("Noturno")
                .createdAt(timestamp)
                .build();
        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Mar calmo")
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.PUBLISHED)
                .dreamSubtype(DreamSubtype.COMMON)
                .clarityLevel(4)
                .occurredAt(LocalDate.of(2026, 12, 18))
                .rawNarrative("Observava o horizonte tranquilo.")
                .freeAssociations("Sensação de pausa.")
                .version(3L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();
        RecallLog recallLog = RecallLog.builder()
                .id(recallLogId)
                .userId(userId)
                .loggedDate(LocalDate.of(2026, 12, 17))
                .createdAt(timestamp)
                .build();

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));
        when(symbolRepository.findAllByUserId(userId)).thenReturn(List.of(symbol));
        when(emotionRepository.findAllByUserId(userId)).thenReturn(List.of(emotion));
        when(tagRepository.findAllByUserId(userId)).thenReturn(List.of(tag));
        when(entryRepository.findAllByUserIdAndFilter(userId, EntryFilter.empty())).thenReturn(List.of(entry));
        when(recallLogRepository.findAllByUserId(userId)).thenReturn(List.of(recallLog));
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, symbolId)));
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, emotionId)));
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, tagId)));

        JsonBackupResponse backup = exportService.exportBackupJson(userId);

        assertThat(backup.schemaVersion()).isEqualTo("2.0");
        assertThat(backup.source()).isEqualTo("oneiros");
        assertThat(backup.exportedAt()).isNotNull();
        assertThat(backup.user().id()).isEqualTo(userId);
        assertThat(backup.user().preferredTheme()).isEqualTo(ThemePreference.LIMINAR);
        assertThat(backup.symbolCategories()).hasSize(1);
        assertThat(backup.symbols()).hasSize(1);
        assertThat(backup.emotions()).hasSize(1);
        assertThat(backup.tags()).hasSize(1);
        assertThat(backup.recallLogs()).hasSize(1);
        assertThat(backup.entries()).hasSize(1);
        assertThat(backup.entries().getFirst().version()).isEqualTo(3L);
        assertThat(backup.entries().getFirst().symbolIds()).containsExactly(symbolId);
        assertThat(backup.entries().getFirst().emotionIds()).containsExactly(emotionId);
        assertThat(backup.entries().getFirst().tagIds()).containsExactly(tagId);

        List<String> userFields = Arrays.stream(JsonBackupResponse.BackupUser.class.getRecordComponents())
                .map(RecordComponent::getName)
                .toList();
        List<String> backupFields = Arrays.stream(JsonBackupResponse.class.getRecordComponents())
                .map(RecordComponent::getName)
                .toList();
        assertThat(userFields).doesNotContain("passwordHash");
        assertThat(backupFields).doesNotContain("refreshTokens");

        String serializedJson = JsonMapper.builder().build().writeValueAsString(backup);
        assertThat(serializedJson)
                .doesNotContain("passwordHash")
                .doesNotContain("superSecretBcryptHashShouldNeverLeak")
                .doesNotContain("refreshTokens")
                .doesNotContain("tokenHash")
                .contains("\"schemaVersion\":\"2.0\"")
                .contains("\"source\":\"oneiros\"")
                .contains("\"recallLogs\"")
                .contains("\"symbolCategories\"");
    }

    @Test
    void exportBackupJsonShouldThrowWhenUserNotFound() {
        UUID missingUserId = UUID.randomUUID();
        when(userRepository.findProfileById(missingUserId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> exportService.exportBackupJson(missingUserId))
                .isInstanceOf(UserNotFoundException.class);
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

    private Map<String, String> readZip(byte[] zipBytes) throws IOException {
        Map<String, String> entries = new LinkedHashMap<>();
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes), StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                entries.put(entry.getName(), new String(zis.readAllBytes(), StandardCharsets.UTF_8));
                zis.closeEntry();
            }
        }
        return entries;
    }
}
