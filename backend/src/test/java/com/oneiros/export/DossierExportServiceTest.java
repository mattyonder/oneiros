package com.oneiros.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryLinkProjection;
import com.oneiros.entry.EntryRepository;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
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
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;

@ExtendWith(MockitoExtension.class)
class DossierExportServiceTest {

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

    private ExportService exportService;

    @BeforeEach
    void setUp() {
        exportService = new ExportService(
                entryRepository,
                symbolRepository,
                symbolCategoryRepository,
                emotionRepository,
                tagRepository,
                recallLogRepository,
                userRepository,
                dossierExportRepository,
                new MarkdownExportFormatter(),
                new DossierPdfGenerator()
        );
    }

    @Test
    void exportDossierPdfShouldRenderValidPortuguesePdfWithMetricsAccentsAndSeparatedSections() throws IOException {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        UUID entry1Id = UUID.randomUUID();
        UUID entry2Id = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 10, 7, 30, 0, 0, ZoneOffset.UTC);

        User user = User.builder()
                .id(userId)
                .name("Mateus Oliveira")
                .email("mateus@oneiros.dev")
                .passwordHash("hash")
                .preferredLanguage("pt-BR")
                .preferredTheme(ThemePreference.PERGAMINHO)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        Entry entry1 = Entry.builder()
                .id(entry1Id)
                .userId(userId)
                .title("Escada sob a neblina")
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.PUBLISHED)
                .dreamSubtype(DreamSubtype.LUCID)
                .clarityLevel(5)
                .occurredAt(LocalDate.of(2026, 12, 10))
                .rawNarrative("Subia uma escada de madeira úmida ouvindo o sino ao longe.")
                .freeAssociations("Lembrou a estação ferroviária da infância.")
                .version(1L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        Entry entry2 = Entry.builder()
                .id(entry2Id)
                .userId(userId)
                .title(null)
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.DRAFT)
                .occurredAt(LocalDate.of(2026, 12, 14))
                .rawNarrative("Acordei com a imagem nítida de um pássaro azul na janela.")
                .freeAssociations("Sensação de transição tranquila.")
                .version(0L)
                .createdAt(timestamp.plusDays(4))
                .updatedAt(timestamp.plusDays(4))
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
                .name("Escada")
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

        DossierExportFilter filter = new DossierExportFilter(
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 20),
                true,
                true,
                null
        );

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));
        when(dossierExportRepository.findChronologicalEntries(userId, filter)).thenReturn(List.of(entry1, entry2));
        when(dossierExportRepository.findPeriodMetrics(userId, filter)).thenReturn(metrics(2, 2, 0, 1, 5.0));
        when(dossierExportRepository.findDreamSubtypeDistribution(userId, filter))
                .thenReturn(List.of(subtype("LUCID", 1)));
        when(dossierExportRepository.countRecallLogsInPeriod(userId, filter.startDate(), filter.endDate()))
                .thenReturn(3L);
        when(dossierExportRepository.findTopSymbols(userId, filter, ExportService.DOSSIER_RANKING_LIMIT))
                .thenReturn(List.of(ranking("Escada", "Arquitetura", 1)));
        when(dossierExportRepository.findTopEmotions(userId, filter, ExportService.DOSSIER_RANKING_LIMIT))
                .thenReturn(List.of(ranking("Serenidade", "LOW_ENERGY_POSITIVE", 1)));
        when(dossierExportRepository.findTopTags(userId, filter, ExportService.DOSSIER_RANKING_LIMIT))
                .thenReturn(List.of(ranking("Noturno", null, 1)));

        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(link(entry1Id, symbolId)));
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(link(entry1Id, emotionId)));
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entry1Id, entry2Id)))
                .thenReturn(List.of(link(entry1Id, tagId)));
        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(symbolId))).thenReturn(List.of(symbol));
        when(symbolCategoryRepository.findAllByUserId(userId)).thenReturn(List.of(category));
        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(emotionId))).thenReturn(List.of(emotion));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId))).thenReturn(List.of(tag));

        ExportedFile file = exportService.exportDossierPdf(userId, filter, Locale.forLanguageTag("pt-BR"));

        assertThat(file.mediaType()).isEqualTo(MediaType.APPLICATION_PDF);
        assertThat(file.filename()).matches("oneiros-dossie-\\d{4}-\\d{2}-\\d{2}\\.pdf");
        assertThat(new String(file.content(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        String extractedText = extractPdfText(file.content());
        assertThat(extractedText)
                .contains("Dossiê de Repertório Onírico")
                .contains("Mateus Oliveira")
                .contains("01/12/2026 a 20/12/2026")
                .contains("Nota de neutralidade")
                .contains("Resumo Objetivo do Período")
                .contains("Registros Cronológicos")
                .contains("Escada sob a neblina")
                .contains("Relato Descritivo")
                .contains("Subia uma escada de madeira úmida")
                .contains("Associações Livres")
                .contains("Lembrou a estação ferroviária da infância.")
                .contains("Sonho sem título")
                .contains("[Rascunho]")
                .contains("Serenidade (Baixa energia, positiva)")
                .contains("Página 1 de");

        verify(dossierExportRepository).findChronologicalEntries(eq(userId), eq(filter));
        verify(dossierExportRepository).countRecallLogsInPeriod(eq(userId), eq(filter.startDate()), eq(filter.endDate()));
    }

    @Test
    void exportDossierPdfShouldOmitFreeAssociationsWhenDisabledAndLocalizeInEnglish() throws IOException {
        UUID userId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 12, 8, 0, 0, 0, ZoneOffset.UTC);

        User user = User.builder()
                .id(userId)
                .name("Clara")
                .email("clara@oneiros.dev")
                .passwordHash("hash")
                .preferredLanguage("en-US")
                .preferredTheme(ThemePreference.NOCTURNE)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title("Lantern over water")
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.PUBLISHED)
                .dreamSubtype(DreamSubtype.COMMON)
                .clarityLevel(4)
                .occurredAt(LocalDate.of(2026, 12, 12))
                .rawNarrative("A quiet lantern drifted across dark water.")
                .freeAssociations("Private association that must not appear when disabled.")
                .version(0L)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        DossierExportFilter filter = new DossierExportFilter(null, null, false, false, EntryType.DREAM);

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));
        when(dossierExportRepository.findChronologicalEntries(userId, filter)).thenReturn(List.of(entry));
        when(dossierExportRepository.findPeriodMetrics(userId, filter)).thenReturn(metrics(1, 1, 0, 0, 4.0));
        when(dossierExportRepository.findDreamSubtypeDistribution(userId, filter)).thenReturn(List.of());
        when(dossierExportRepository.countRecallLogsInPeriod(userId, null, null)).thenReturn(0L);
        when(dossierExportRepository.findTopSymbols(userId, filter, ExportService.DOSSIER_RANKING_LIMIT)).thenReturn(List.of());
        when(dossierExportRepository.findTopEmotions(userId, filter, ExportService.DOSSIER_RANKING_LIMIT)).thenReturn(List.of());
        when(dossierExportRepository.findTopTags(userId, filter, ExportService.DOSSIER_RANKING_LIMIT)).thenReturn(List.of());
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entryId))).thenReturn(List.of());
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entryId))).thenReturn(List.of());
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entryId))).thenReturn(List.of());

        ExportedFile file = exportService.exportDossierPdf(userId, filter, Locale.US);

        assertThat(file.filename()).matches("oneiros-dossier-\\d{4}-\\d{2}-\\d{2}\\.pdf");
        String extractedText = extractPdfText(file.content());

        assertThat(extractedText)
                .contains("Dream Repertoire Dossier")
                .contains("Objective Period Summary")
                .contains("Chronological Records")
                .contains("Descriptive Narrative")
                .contains("A quiet lantern drifted across dark water.")
                .contains("Page 1 of")
                .doesNotContain("Free Associations")
                .doesNotContain("Private association that must not appear when disabled.");
    }

    @Test
    void exportDossierPdfShouldGenerateValidPdfForEmptyPeriodAndShowRecallLogsCount() throws IOException {
        UUID userId = UUID.randomUUID();
        OffsetDateTime timestamp = OffsetDateTime.of(2026, 12, 18, 9, 0, 0, 0, ZoneOffset.UTC);

        User user = User.builder()
                .id(userId)
                .name("Ana")
                .email("ana@oneiros.dev")
                .passwordHash("hash")
                .preferredLanguage("pt-BR")
                .preferredTheme(ThemePreference.NOCTURNE)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        when(userRepository.findProfileById(userId)).thenReturn(Optional.of(user));
        when(dossierExportRepository.findChronologicalEntries(eq(userId), any(DossierExportFilter.class)))
                .thenReturn(List.of());
        when(dossierExportRepository.findPeriodMetrics(eq(userId), any(DossierExportFilter.class)))
                .thenReturn(metrics(0, 0, 0, 0, null));
        when(dossierExportRepository.findDreamSubtypeDistribution(eq(userId), any(DossierExportFilter.class)))
                .thenReturn(List.of());
        when(dossierExportRepository.countRecallLogsInPeriod(userId, null, null)).thenReturn(4L);
        when(dossierExportRepository.findTopSymbols(eq(userId), any(DossierExportFilter.class), eq(8)))
                .thenReturn(List.of());
        when(dossierExportRepository.findTopEmotions(eq(userId), any(DossierExportFilter.class), eq(8)))
                .thenReturn(List.of());
        when(dossierExportRepository.findTopTags(eq(userId), any(DossierExportFilter.class), eq(8)))
                .thenReturn(List.of());

        ExportedFile file = exportService.exportDossierPdf(userId, null, Locale.forLanguageTag("pt-BR"));

        ArgumentCaptor<DossierExportFilter> filterCaptor = ArgumentCaptor.forClass(DossierExportFilter.class);
        verify(dossierExportRepository).findChronologicalEntries(eq(userId), filterCaptor.capture());
        assertThat(filterCaptor.getValue().effectiveIncludeDrafts()).isFalse();
        assertThat(filterCaptor.getValue().effectiveIncludeFreeAssociations()).isTrue();

        assertThat(new String(file.content(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        String extractedText = extractPdfText(file.content());
        assertThat(extractedText)
                .contains("Nenhuma entrada registrada corresponde aos critérios selecionados")
                .contains("Registros de \"Não lembrei hoje\" neste recorte: 4.");
    }

    @Test
    void exportDossierPdfShouldRejectInvertedDateRange() {
        UUID userId = UUID.randomUUID();
        DossierExportFilter invalidFilter = new DossierExportFilter(
                LocalDate.of(2026, 12, 21),
                LocalDate.of(2026, 12, 1),
                false,
                true,
                null
        );

        assertThatThrownBy(() -> exportService.exportDossierPdf(userId, invalidFilter, Locale.forLanguageTag("pt-BR")))
                .isInstanceOf(FieldValidationException.class);
    }

    private String extractPdfText(byte[] pdfBytes) throws IOException {
        try (PdfReader reader = new PdfReader(pdfBytes)) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            StringBuilder text = new StringBuilder();
            for (int page = 1; page <= reader.getNumberOfPages(); page++) {
                text.append(extractor.getTextFromPage(page)).append('\n');
            }
            return text.toString();
        }
    }

    private DossierMetricsProjection metrics(
            long total,
            long dreams,
            long reflections,
            long drafts,
            Double avgClarity
    ) {
        return new DossierMetricsProjection() {
            @Override
            public long getTotalEntries() {
                return total;
            }

            @Override
            public long getDreamCount() {
                return dreams;
            }

            @Override
            public long getReflectionCount() {
                return reflections;
            }

            @Override
            public long getDraftCount() {
                return drafts;
            }

            @Override
            public Double getAverageDreamClarity() {
                return avgClarity;
            }

            @Override
            public LocalDate getFirstOccurredAt() {
                return total > 0 ? LocalDate.of(2026, 12, 10) : null;
            }

            @Override
            public LocalDate getLastOccurredAt() {
                return total > 0 ? LocalDate.of(2026, 12, 14) : null;
            }
        };
    }

    private DossierSubtypeCountProjection subtype(String dreamSubtype, long count) {
        return new DossierSubtypeCountProjection() {
            @Override
            public String getDreamSubtype() {
                return dreamSubtype;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
    }

    private DossierRankingProjection ranking(String name, String secondaryLabel, long count) {
        return new DossierRankingProjection() {
            @Override
            public String getName() {
                return name;
            }

            @Override
            public String getSecondaryLabel() {
                return secondaryLabel;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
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
