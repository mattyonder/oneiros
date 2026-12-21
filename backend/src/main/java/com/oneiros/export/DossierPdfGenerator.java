package com.oneiros.export;

import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.ColumnText;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfTemplate;
import com.lowagie.text.pdf.PdfWriter;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.tag.Tag;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class DossierPdfGenerator {

    private static final Color INK_PRIMARY = new Color(39, 29, 22);
    private static final Color INK_SECONDARY = new Color(92, 80, 71);
    private static final Color ACCENT_INDIGO = new Color(73, 78, 156);
    private static final Color ACCENT_WARM = new Color(154, 82, 32);
    private static final Color SURFACE_WARM = new Color(247, 243, 236);
    private static final Color SURFACE_WHITE = new Color(255, 255, 255);
    private static final Color BORDER_SUBTLE = new Color(215, 208, 196);

    private static final DateTimeFormatter PT_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter EN_DATE = DateTimeFormatter.ISO_LOCAL_DATE;

    public byte[] generate(DossierDocumentData data, Locale locale) {
        boolean english = isEnglish(locale);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();

        try {
            BaseFont serifRegular = BaseFont.createFont(BaseFont.TIMES_ROMAN, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
            BaseFont serifBold = BaseFont.createFont(BaseFont.TIMES_BOLD, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
            BaseFont serifItalic = BaseFont.createFont(BaseFont.TIMES_ITALIC, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
            BaseFont sansRegular = BaseFont.createFont(BaseFont.HELVETICA, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
            BaseFont sansBold = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);

            Fonts fonts = new Fonts(serifRegular, serifBold, serifItalic, sansRegular, sansBold);

            Document document = new Document(PageSize.A4, 48f, 48f, 52f, 54f);
            PdfWriter writer = PdfWriter.getInstance(document, outputStream);
            writer.setPageEvent(new DossierPageEventHelper(fonts, english));

            document.addTitle(english ? "Oneiros - Dream Repertoire Dossier" : "Oneiros - Dossiê de Repertório Onírico");
            document.addAuthor(data.getUserName());
            document.addCreator("Oneiros");
            document.open();

            addCoverHeader(document, data, fonts, english);
            addObjectiveSummary(document, data, fonts, english);
            addChronologicalEntries(document, data, fonts, english);

            document.close();
            return outputStream.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        } catch (DocumentException ex) {
            throw new IllegalStateException("Failed to render dossier PDF", ex);
        }
    }

    public String buildFilename(LocalDate generatedDate, Locale locale) {
        String prefix = isEnglish(locale) ? "oneiros-dossier-" : "oneiros-dossie-";
        return prefix + generatedDate + ".pdf";
    }

    private void addCoverHeader(Document document, DossierDocumentData data, Fonts fonts, boolean english)
            throws DocumentException {
        Paragraph eyebrow = new Paragraph("ONEIROS", fonts.eyebrow);
        eyebrow.setSpacingAfter(4f);
        document.add(eyebrow);

        Paragraph title = new Paragraph(
                english ? "Dream Repertoire Dossier" : "Dossiê de Repertório Onírico",
                fonts.coverTitle
        );
        title.setSpacingAfter(12f);
        document.add(title);

        PdfPTable metaTable = new PdfPTable(2);
        metaTable.setWidthPercentage(100f);
        metaTable.setWidths(new float[]{1f, 1f});
        metaTable.setSpacingAfter(10f);

        addMetaCell(metaTable, english ? "Author" : "Titular", data.getUserName(), fonts);
        addMetaCell(metaTable, english ? "Covered period" : "Período coberto", formatCoveredPeriod(data, english), fonts);
        addMetaCell(
                metaTable,
                english ? "Generated on" : "Gerado em",
                formatDate(data.getGeneratedDate(), english),
                fonts
        );
        addMetaCell(metaTable, english ? "Document scope" : "Escopo do documento", formatScope(data.getFilter(), english), fonts);
        document.add(metaTable);

        PdfPTable neutralityBox = new PdfPTable(1);
        neutralityBox.setWidthPercentage(100f);
        neutralityBox.setSpacingAfter(18f);

        PdfPCell noteCell = new PdfPCell();
        noteCell.setBackgroundColor(SURFACE_WARM);
        noteCell.setBorderColor(BORDER_SUBTLE);
        noteCell.setBorderWidth(0.6f);
        noteCell.setBorderColorLeft(ACCENT_INDIGO);
        noteCell.setBorderWidthLeft(2.5f);
        noteCell.setPaddingTop(8f);
        noteCell.setPaddingBottom(8f);
        noteCell.setPaddingLeft(10f);
        noteCell.setPaddingRight(10f);

        String neutralityText = english
                ? "Neutrality note: this document compiles author-written records in chronological order alongside strictly objective frequency indicators. Oneiros does not generate automated interpretations, diagnoses, or clinical assessments."
                : "Nota de neutralidade: este documento reúne registros autorais em ordem cronológica e indicadores estritamente objetivos de frequência. O Oneiros não realiza interpretações, diagnósticos ou pareceres automáticos.";
        Paragraph noteParagraph = new Paragraph(neutralityText, fonts.smallSecondary);
        noteParagraph.setLeading(13f);
        noteCell.addElement(noteParagraph);
        neutralityBox.addCell(noteCell);
        document.add(neutralityBox);
    }

    private void addMetaCell(PdfPTable table, String label, String value, Fonts fonts) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(SURFACE_WARM);
        cell.setBorderColor(BORDER_SUBTLE);
        cell.setBorderWidth(0.5f);
        cell.setPaddingTop(6f);
        cell.setPaddingBottom(6f);
        cell.setPaddingLeft(9f);
        cell.setPaddingRight(9f);

        Paragraph p = new Paragraph();
        p.setLeading(13f);
        p.add(new Chunk(label + "\n", fonts.metaLabel));
        p.add(new Chunk(safeText(value), fonts.metaValue));
        cell.addElement(p);
        table.addCell(cell);
    }

    private void addObjectiveSummary(Document document, DossierDocumentData data, Fonts fonts, boolean english)
            throws DocumentException {
        addSectionHeading(
                document,
                english ? "Objective Period Summary" : "Resumo Objetivo do Período",
                fonts
        );

        PdfPTable kpiTable = new PdfPTable(4);
        kpiTable.setWidthPercentage(100f);
        kpiTable.setWidths(new float[]{1f, 1.2f, 1f, 1f});
        kpiTable.setSpacingAfter(12f);

        addKpiCell(kpiTable, english ? "Total entries" : "Total de entradas", String.valueOf(data.getTotalEntries()), fonts);
        addKpiCell(
                kpiTable,
                english ? "Dreams / Reflections" : "Sonhos / Reflexões",
                data.getDreamCount() + " / " + data.getReflectionCount(),
                fonts
        );
        addKpiCell(
                kpiTable,
                english ? "No-recall logs" : "Dias sem lembrança",
                String.valueOf(data.getRecallLogsCount()),
                fonts
        );
        addKpiCell(
                kpiTable,
                english ? "Mean clarity" : "Média de clareza",
                formatClarityAverage(data.getAverageDreamClarity(), english),
                fonts
        );
        document.add(kpiTable);

        if (!data.getDreamSubtypes().isEmpty()) {
            String subtypeLine = data.getDreamSubtypes().stream()
                    .map(item -> formatDreamSubtypeLabel(item.getDreamSubtype(), english) + ": " + item.getOccurrenceCount())
                    .collect(Collectors.joining("  |  "));

            Paragraph subtypeParagraph = new Paragraph();
            subtypeParagraph.setLeading(14f);
            subtypeParagraph.setSpacingAfter(10f);
            subtypeParagraph.add(new Chunk(
                    (english ? "Dream subtypes: " : "Subtipos de sonho: "),
                    fonts.metaLabel
            ));
            subtypeParagraph.add(new Chunk(subtypeLine, fonts.bodySans));
            document.add(subtypeParagraph);
        }

        boolean hasRankings = !data.getTopSymbols().isEmpty()
                || !data.getTopEmotions().isEmpty()
                || !data.getTopTags().isEmpty();

        if (hasRankings) {
            PdfPTable rankingsTable = new PdfPTable(3);
            rankingsTable.setWidthPercentage(100f);
            rankingsTable.setWidths(new float[]{1f, 1.15f, 0.85f});
            rankingsTable.setSpacingAfter(16f);
            rankingsTable.setKeepTogether(true);

            addRankingColumn(
                    rankingsTable,
                    english ? "Recurring symbols" : "Símbolos mais frequentes",
                    data.getTopSymbols(),
                    false,
                    fonts,
                    english
            );
            addRankingColumn(
                    rankingsTable,
                    english ? "Recurring emotions" : "Emoções mais frequentes",
                    data.getTopEmotions(),
                    true,
                    fonts,
                    english
            );
            addRankingColumn(
                    rankingsTable,
                    english ? "Recurring tags" : "Tags mais frequentes",
                    data.getTopTags(),
                    false,
                    fonts,
                    english
            );
            document.add(rankingsTable);
        }
    }

    private void addKpiCell(PdfPTable table, String label, String value, Fonts fonts) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(SURFACE_WHITE);
        cell.setBorderColor(BORDER_SUBTLE);
        cell.setBorderWidth(0.6f);
        cell.setPaddingTop(8f);
        cell.setPaddingBottom(8f);
        cell.setPaddingLeft(8f);
        cell.setPaddingRight(8f);

        Paragraph p = new Paragraph();
        p.setLeading(14f);
        p.add(new Chunk(label + "\n", fonts.metaLabel));
        p.add(new Chunk(value, fonts.kpiValue));
        cell.addElement(p);
        table.addCell(cell);
    }

    private void addRankingColumn(
            PdfPTable table,
            String title,
            List<DossierRankingProjection> items,
            boolean isEmotionRanking,
            Fonts fonts,
            boolean english
    ) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(SURFACE_WARM);
        cell.setBorderColor(BORDER_SUBTLE);
        cell.setBorderWidth(0.5f);
        cell.setPadding(8f);

        Paragraph header = new Paragraph(title, fonts.subHeadingSans);
        header.setSpacingAfter(5f);
        cell.addElement(header);

        if (items.isEmpty()) {
            Paragraph empty = new Paragraph(english ? "None in period." : "Nenhum no período.", fonts.smallSecondary);
            cell.addElement(empty);
        } else {
            for (DossierRankingProjection item : items) {
                StringBuilder line = new StringBuilder();
                line.append(safeText(item.getName()));
                if (item.getSecondaryLabel() != null && !item.getSecondaryLabel().isBlank()) {
                    String secondary = isEmotionRanking
                            ? formatQuadrantLabel(item.getSecondaryLabel(), english)
                            : item.getSecondaryLabel();
                    if (secondary != null && !secondary.isBlank()) {
                        line.append(" (").append(safeText(secondary)).append(')');
                    }
                }
                line.append(" - ").append(item.getOccurrenceCount());
                Paragraph itemParagraph = new Paragraph(line.toString(), fonts.smallPrimary);
                itemParagraph.setLeading(12.5f);
                itemParagraph.setSpacingAfter(2.5f);
                cell.addElement(itemParagraph);
            }
        }

        table.addCell(cell);
    }

    private void addChronologicalEntries(Document document, DossierDocumentData data, Fonts fonts, boolean english)
            throws DocumentException {
        addSectionHeading(
                document,
                english ? "Chronological Records" : "Registros Cronológicos",
                fonts
        );

        if (data.getEntries().isEmpty()) {
            PdfPTable emptyBox = new PdfPTable(1);
            emptyBox.setWidthPercentage(100f);
            PdfPCell cell = new PdfPCell();
            cell.setBackgroundColor(SURFACE_WARM);
            cell.setBorderColor(BORDER_SUBTLE);
            cell.setBorderWidth(0.6f);
            cell.setPadding(12f);

            String primaryNotice = english
                    ? "No recorded entries match the selected filters for this period."
                    : "Nenhuma entrada registrada corresponde aos critérios selecionados para este período.";
            Paragraph notice = new Paragraph(primaryNotice, fonts.proseRegular);
            notice.setLeading(15f);
            cell.addElement(notice);

            if (data.getRecallLogsCount() > 0) {
                String recallNotice = english
                        ? "No-recall days logged in this period: " + data.getRecallLogsCount() + "."
                        : "Registros de \"Não lembrei hoje\" neste recorte: " + data.getRecallLogsCount() + ".";
                Paragraph recallParagraph = new Paragraph(recallNotice, fonts.smallSecondary);
                recallParagraph.setSpacingBefore(6f);
                cell.addElement(recallParagraph);
            }

            emptyBox.addCell(cell);
            document.add(emptyBox);
            return;
        }

        boolean includeFreeAssociations = data.getFilter().effectiveIncludeFreeAssociations();

        for (int index = 0; index < data.getEntries().size(); index++) {
            DossierDocumentData.DossierEntryItem item = data.getEntries().get(index);
            addSingleEntryBlock(document, item, includeFreeAssociations, fonts, english);

            if (index < data.getEntries().size() - 1) {
                addDivider(document);
            }
        }
    }

    private void addSingleEntryBlock(
            Document document,
            DossierDocumentData.DossierEntryItem item,
            boolean includeFreeAssociations,
            Fonts fonts,
            boolean english
    ) throws DocumentException {
        Entry entry = item.getEntry();

        PdfPTable headerBlock = new PdfPTable(1);
        headerBlock.setWidthPercentage(100f);
        headerBlock.setKeepTogether(true);
        headerBlock.setSpacingBefore(6f);
        headerBlock.setSpacingAfter(6f);

        PdfPCell headerCell = new PdfPCell();
        headerCell.setBorder(Rectangle.NO_BORDER);
        headerCell.setPadding(0f);

        Paragraph metaLine = new Paragraph(buildEntryMetadataLine(entry, english), fonts.entryMeta);
        metaLine.setLeading(12.5f);
        metaLine.setSpacingAfter(3f);
        headerCell.addElement(metaLine);

        String displayTitle = resolveDisplayTitle(entry, english);
        boolean isUntitled = entry.getTitle() == null || entry.getTitle().isBlank();
        Paragraph titleParagraph = new Paragraph(displayTitle, isUntitled ? fonts.entryTitleUntitled : fonts.entryTitle);
        titleParagraph.setLeading(17f);
        titleParagraph.setSpacingAfter(4f);
        headerCell.addElement(titleParagraph);

        addTaxonomyLines(headerCell, item, fonts, english);

        Paragraph narrativeHeading = new Paragraph(
                english ? "Descriptive Narrative" : "Relato Descritivo",
                fonts.blockLabel
        );
        narrativeHeading.setSpacingBefore(6f);
        narrativeHeading.setSpacingAfter(2f);
        headerCell.addElement(narrativeHeading);

        headerBlock.addCell(headerCell);
        document.add(headerBlock);

        addProseParagraphs(document, entry.getRawNarrative(), fonts.proseRegular, 4f);

        if (includeFreeAssociations && entry.getFreeAssociations() != null && !entry.getFreeAssociations().isBlank()) {
            PdfPTable associationsTable = new PdfPTable(1);
            associationsTable.setWidthPercentage(100f);
            associationsTable.setSplitRows(true);
            associationsTable.setSplitLate(false);
            associationsTable.setSpacingBefore(6f);
            associationsTable.setSpacingAfter(6f);

            PdfPCell assocCell = new PdfPCell();
            assocCell.setBackgroundColor(SURFACE_WARM);
            assocCell.setBorderColor(BORDER_SUBTLE);
            assocCell.setBorderWidth(0.5f);
            assocCell.setBorderColorLeft(ACCENT_INDIGO);
            assocCell.setBorderWidthLeft(2.5f);
            assocCell.setPaddingTop(7f);
            assocCell.setPaddingBottom(7f);
            assocCell.setPaddingLeft(10f);
            assocCell.setPaddingRight(10f);

            Paragraph assocHeading = new Paragraph(
                    english ? "Free Associations" : "Associações Livres",
                    fonts.blockLabelAccent
            );
            assocHeading.setSpacingAfter(4f);
            assocCell.addElement(assocHeading);

            for (String line : splitParagraphs(entry.getFreeAssociations())) {
                Paragraph p = new Paragraph(line, fonts.proseItalic);
                p.setLeading(14.5f);
                p.setSpacingAfter(3f);
                assocCell.addElement(p);
            }

            associationsTable.addCell(assocCell);
            document.add(associationsTable);
        }
    }

    private void addTaxonomyLines(
            PdfPCell container,
            DossierDocumentData.DossierEntryItem item,
            Fonts fonts,
            boolean english
    ) {
        if (!item.getSymbols().isEmpty()) {
            Map<UUID, SymbolCategory> categoriesById = item.getCategoriesById();
            String symbolsText = item.getSymbols().stream()
                    .map(symbol -> {
                        SymbolCategory cat = symbol.getCategoryId() != null ? categoriesById.get(symbol.getCategoryId()) : null;
                        if (cat != null && cat.getName() != null && !cat.getName().isBlank()) {
                            return safeText(symbol.getName()) + " (" + safeText(cat.getName()) + ")";
                        }
                        return safeText(symbol.getName());
                    })
                    .collect(Collectors.joining(", "));
            addLabeledInlineLine(container, english ? "Symbols: " : "Símbolos: ", symbolsText, fonts);
        }

        if (!item.getEmotions().isEmpty()) {
            String emotionsText = item.getEmotions().stream()
                    .map(emotion -> formatEmotionWithQuadrant(emotion, english))
                    .collect(Collectors.joining(", "));
            addLabeledInlineLine(container, english ? "Emotions: " : "Emoções: ", emotionsText, fonts);
        }

        if (!item.getTags().isEmpty()) {
            String tagsText = item.getTags().stream()
                    .map(tag -> "#" + safeText(tag.getName()))
                    .collect(Collectors.joining(", "));
            addLabeledInlineLine(container, "Tags: ", tagsText, fonts);
        }
    }

    private void addLabeledInlineLine(PdfPCell container, String label, String value, Fonts fonts) {
        Paragraph p = new Paragraph();
        p.setLeading(12.5f);
        p.setSpacingAfter(2f);
        p.add(new Chunk(label, fonts.metaLabel));
        p.add(new Chunk(value, fonts.smallPrimary));
        container.addElement(p);
    }

    private void addProseParagraphs(Document document, String text, Font font, float spacingAfter)
            throws DocumentException {
        List<String> paragraphs = splitParagraphs(text);
        for (int i = 0; i < paragraphs.size(); i++) {
            Paragraph paragraph = new Paragraph(paragraphs.get(i), font);
            paragraph.setLeading(15.5f);
            paragraph.setSpacingAfter(i == paragraphs.size() - 1 ? spacingAfter + 2f : spacingAfter);
            document.add(paragraph);
        }
    }

    private List<String> splitParagraphs(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String[] rawLines = text.trim().split("\\r?\\n");
        List<String> result = new ArrayList<>();
        for (String line : rawLines) {
            String trimmed = line.trim();
            if (!trimmed.isEmpty()) {
                result.add(safeText(trimmed));
            }
        }
        return result;
    }

    private void addSectionHeading(Document document, String text, Fonts fonts) throws DocumentException {
        Paragraph heading = new Paragraph(text, fonts.sectionHeading);
        heading.setKeepTogether(true);
        heading.setSpacingBefore(4f);
        heading.setSpacingAfter(8f);
        document.add(heading);
    }

    private void addDivider(Document document) throws DocumentException {
        PdfPTable divider = new PdfPTable(1);
        divider.setWidthPercentage(100f);
        divider.setSpacingBefore(6f);
        divider.setSpacingAfter(8f);

        PdfPCell cell = new PdfPCell();
        cell.setFixedHeight(1f);
        cell.setBorder(Rectangle.BOTTOM);
        cell.setBorderColorBottom(BORDER_SUBTLE);
        cell.setBorderWidthBottom(0.6f);
        divider.addCell(cell);
        document.add(divider);
    }

    private String buildEntryMetadataLine(Entry entry, boolean english) {
        List<String> parts = new ArrayList<>();
        if (entry.getOccurredAt() != null) {
            parts.add(formatDate(entry.getOccurredAt(), english));
        }
        if (entry.getEntryType() != null) {
            parts.add(formatEntryTypeLabel(entry.getEntryType(), english));
        }
        if (entry.getEntryType() == EntryType.DREAM && entry.getDreamSubtype() != null) {
            parts.add(formatDreamSubtypeLabel(entry.getDreamSubtype().name(), english));
        }
        if (entry.getEntryType() == EntryType.DREAM && entry.getClarityLevel() != null) {
            parts.add((english ? "Clarity " : "Clareza ") + entry.getClarityLevel() + "/5");
        }
        if (entry.getEntryStatus() == EntryStatus.DRAFT) {
            parts.add(english ? "[Draft]" : "[Rascunho]");
        }
        return String.join("  |  ", parts);
    }

    private String resolveDisplayTitle(Entry entry, boolean english) {
        if (entry.getTitle() != null && !entry.getTitle().isBlank()) {
            return safeText(entry.getTitle().trim());
        }
        if (entry.getEntryType() == EntryType.REFLECTION) {
            return english ? "Untitled reflection" : "Reflexão sem título";
        }
        return english ? "Untitled dream" : "Sonho sem título";
    }

    private String formatCoveredPeriod(DossierDocumentData data, boolean english) {
        LocalDate start = data.getFilter().startDate();
        LocalDate end = data.getFilter().endDate();
        if (start != null && end != null) {
            return formatDate(start, english) + (english ? " to " : " a ") + formatDate(end, english);
        }
        if (start != null) {
            return (english ? "From " : "A partir de ") + formatDate(start, english);
        }
        if (end != null) {
            return (english ? "Until " : "Até ") + formatDate(end, english);
        }
        if (data.getFirstOccurredAt() != null && data.getLastOccurredAt() != null) {
            String base = english ? "All time (" : "Todo o período (";
            return base + formatDate(data.getFirstOccurredAt(), english)
                    + (english ? " to " : " a ")
                    + formatDate(data.getLastOccurredAt(), english) + ")";
        }
        return english ? "All time" : "Todo o período";
    }

    private String formatScope(DossierExportFilter filter, boolean english) {
        List<String> parts = new ArrayList<>();
        if (filter.entryType() != null) {
            parts.add(formatEntryTypeLabel(filter.entryType(), english));
        } else {
            parts.add(english ? "Dreams and reflections" : "Sonhos e reflexões");
        }
        parts.add(filter.effectiveIncludeDrafts()
                ? (english ? "with drafts" : "com rascunhos")
                : (english ? "published only" : "apenas publicados"));
        parts.add(filter.effectiveIncludeFreeAssociations()
                ? (english ? "with free associations" : "com associações livres")
                : (english ? "raw narrative only" : "apenas relato bruto"));
        return String.join(", ", parts);
    }

    private String formatClarityAverage(Double average, boolean english) {
        if (average == null) {
            return "-";
        }
        Locale numberLocale = english ? Locale.US : Locale.forLanguageTag("pt-BR");
        return String.format(numberLocale, "%.1f / 5", average);
    }

    private String formatEmotionWithQuadrant(Emotion emotion, boolean english) {
        String name = safeText(emotion.getName());
        if (emotion.getQuadrant() == null) {
            return name;
        }
        String quadrantLabel = formatQuadrantLabel(emotion.getQuadrant().name(), english);
        return name + " (" + quadrantLabel + ")";
    }

    private String formatQuadrantLabel(String quadrantName, boolean english) {
        if (quadrantName == null) {
            return null;
        }
        try {
            EmotionQuadrant quadrant = EmotionQuadrant.valueOf(quadrantName);
            return switch (quadrant) {
                case HIGH_ENERGY_POSITIVE -> english ? "High energy, positive" : "Alta energia, positiva";
                case HIGH_ENERGY_NEGATIVE -> english ? "High energy, negative" : "Alta energia, negativa";
                case LOW_ENERGY_NEGATIVE -> english ? "Low energy, negative" : "Baixa energia, negativa";
                case LOW_ENERGY_POSITIVE -> english ? "Low energy, positive" : "Baixa energia, positiva";
            };
        } catch (IllegalArgumentException ex) {
            return quadrantName;
        }
    }

    private String formatEntryTypeLabel(EntryType entryType, boolean english) {
        return switch (entryType) {
            case DREAM -> english ? "Dream" : "Sonho";
            case REFLECTION -> english ? "Reflection" : "Reflexão";
        };
    }

    private String formatDreamSubtypeLabel(String subtypeName, boolean english) {
        if (subtypeName == null) {
            return "";
        }
        try {
            DreamSubtype subtype = DreamSubtype.valueOf(subtypeName);
            return switch (subtype) {
                case COMMON -> english ? "Common" : "Comum";
                case RECURRENT -> english ? "Recurrent" : "Recorrente";
                case LUCID -> english ? "Lucid" : "Lúcido";
                case NIGHTMARE -> english ? "Nightmare" : "Pesadelo";
                case FRAGMENT -> english ? "Fragment" : "Fragmento";
            };
        } catch (IllegalArgumentException ex) {
            return subtypeName;
        }
    }

    private String formatDate(LocalDate date, boolean english) {
        if (date == null) {
            return "-";
        }
        return (english ? EN_DATE : PT_DATE).format(date);
    }

    private String safeText(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace('\u2014', '-')
                .replace('\u2013', '-')
                .replace('\u00A0', ' ');
    }

    private boolean isEnglish(Locale locale) {
        return locale != null && "en".equalsIgnoreCase(locale.getLanguage());
    }

    private static final class Fonts {

        final BaseFont sansRegularBase;
        final Font eyebrow;
        final Font coverTitle;
        final Font sectionHeading;
        final Font subHeadingSans;
        final Font metaLabel;
        final Font metaValue;
        final Font kpiValue;
        final Font bodySans;
        final Font smallPrimary;
        final Font smallSecondary;
        final Font entryMeta;
        final Font entryTitle;
        final Font entryTitleUntitled;
        final Font blockLabel;
        final Font blockLabelAccent;
        final Font proseRegular;
        final Font proseItalic;
        final Font footer;

        Fonts(
                BaseFont serifRegular,
                BaseFont serifBold,
                BaseFont serifItalic,
                BaseFont sansRegular,
                BaseFont sansBold
        ) {
            this.sansRegularBase = sansRegular;
            this.eyebrow = new Font(sansBold, 8.5f, Font.NORMAL, ACCENT_INDIGO);
            this.coverTitle = new Font(serifBold, 20f, Font.NORMAL, INK_PRIMARY);
            this.sectionHeading = new Font(serifBold, 13.5f, Font.NORMAL, ACCENT_INDIGO);
            this.subHeadingSans = new Font(sansBold, 9f, Font.NORMAL, INK_PRIMARY);
            this.metaLabel = new Font(sansBold, 8f, Font.NORMAL, INK_SECONDARY);
            this.metaValue = new Font(sansRegular, 9.5f, Font.NORMAL, INK_PRIMARY);
            this.kpiValue = new Font(serifBold, 14f, Font.NORMAL, INK_PRIMARY);
            this.bodySans = new Font(sansRegular, 9.5f, Font.NORMAL, INK_PRIMARY);
            this.smallPrimary = new Font(sansRegular, 8.5f, Font.NORMAL, INK_PRIMARY);
            this.smallSecondary = new Font(sansRegular, 8.5f, Font.NORMAL, INK_SECONDARY);
            this.entryMeta = new Font(sansBold, 8.5f, Font.NORMAL, ACCENT_WARM);
            this.entryTitle = new Font(serifBold, 13f, Font.NORMAL, INK_PRIMARY);
            this.entryTitleUntitled = new Font(serifItalic, 13f, Font.NORMAL, INK_SECONDARY);
            this.blockLabel = new Font(sansBold, 8.5f, Font.NORMAL, INK_SECONDARY);
            this.blockLabelAccent = new Font(sansBold, 8.5f, Font.NORMAL, ACCENT_INDIGO);
            this.proseRegular = new Font(serifRegular, 10.5f, Font.NORMAL, INK_PRIMARY);
            this.proseItalic = new Font(serifItalic, 10f, Font.NORMAL, INK_PRIMARY);
            this.footer = new Font(sansRegular, 8f, Font.NORMAL, INK_SECONDARY);
        }
    }

    private static final class DossierPageEventHelper extends PdfPageEventHelper {

        private final Fonts fonts;
        private final boolean english;
        private PdfTemplate totalPagesTemplate;
        private int renderedPages;

        DossierPageEventHelper(Fonts fonts, boolean english) {
            this.fonts = fonts;
            this.english = english;
        }

        @Override
        public void onOpenDocument(PdfWriter writer, Document document) {
            this.totalPagesTemplate = writer.getDirectContent().createTemplate(28f, 12f);
        }

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            this.renderedPages++;
            PdfContentByte cb = writer.getDirectContent();
            float lineY = document.bottom() - 12f;
            float textY = document.bottom() - 24f;

            cb.saveState();
            cb.setColorStroke(BORDER_SUBTLE);
            cb.setLineWidth(0.5f);
            cb.moveTo(document.left(), lineY);
            cb.lineTo(document.right(), lineY);
            cb.stroke();
            cb.restoreState();

            String leftLabel = english
                    ? "Oneiros - Dream Repertoire Dossier"
                    : "Oneiros - Dossiê de Repertório Onírico";
            ColumnText.showTextAligned(
                    cb,
                    Element.ALIGN_LEFT,
                    new Phrase(leftLabel, fonts.footer),
                    document.left(),
                    textY,
                    0f
            );

            String pagePrefix = english
                    ? "Page " + this.renderedPages + " of "
                    : "Página " + this.renderedPages + " de ";
            float rightAnchor = document.right() - 18f;

            ColumnText.showTextAligned(
                    cb,
                    Element.ALIGN_RIGHT,
                    new Phrase(pagePrefix, fonts.footer),
                    rightAnchor,
                    textY,
                    0f
            );
            cb.addTemplate(totalPagesTemplate, rightAnchor + 1f, textY);
        }

        @Override
        public void onCloseDocument(PdfWriter writer, Document document) {
            if (totalPagesTemplate == null) {
                return;
            }
            ColumnText.showTextAligned(
                    totalPagesTemplate,
                    Element.ALIGN_LEFT,
                    new Phrase(String.valueOf(this.renderedPages), fonts.footer),
                    0f,
                    0f,
                    0f
            );
        }
    }
}
