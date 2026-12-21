package com.oneiros.export;

import com.oneiros.emotion.Emotion;
import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.tag.Tag;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class MarkdownExportFormatter {

    private static final int MAX_SLUG_LENGTH = 60;
    private static final int MAX_SYMBOL_FILENAME_LENGTH = 80;

    public String buildSingleEntryFilename(Entry entry, Locale locale) {
        String datePart = formatDatePrefix(entry.getOccurredAt());
        String slug = buildEntrySlug(entry, locale);
        return datePart + "-" + slug + ".md";
    }

    public String buildBatchEntryPath(Entry entry, Locale locale, Set<String> usedPaths) {
        String datePart = formatDatePrefix(entry.getOccurredAt());
        String slug = buildEntrySlug(entry, locale);
        String shortId = extractShortId(entry.getId());
        String baseName = datePart + "-" + slug + "-" + shortId;
        String candidate = "entries/" + baseName + ".md";
        int suffix = 2;
        while (!usedPaths.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = "entries/" + baseName + "-" + suffix + ".md";
            suffix++;
        }
        return candidate;
    }

    public String buildSymbolNotePath(Symbol symbol, Set<String> usedPaths) {
        String safeName = sanitizeSymbolFilename(symbol.getName());
        String candidate = "symbols/" + safeName + ".md";
        if (usedPaths.add(candidate.toLowerCase(Locale.ROOT))) {
            return candidate;
        }
        String shortId = extractShortId(symbol.getId());
        String baseWithId = safeName + "-" + shortId;
        candidate = "symbols/" + baseWithId + ".md";
        int suffix = 2;
        while (!usedPaths.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = "symbols/" + baseWithId + "-" + suffix + ".md";
            suffix++;
        }
        return candidate;
    }

    public String formatEntryMarkdown(
            Entry entry,
            List<Symbol> symbols,
            Map<UUID, SymbolCategory> categoriesById,
            List<Emotion> emotions,
            List<Tag> tags,
            Locale locale
    ) {
        boolean english = isEnglish(locale);
        String displayTitle = resolveDisplayTitle(entry, english);
        List<String> emotionNames = emotions.stream().map(Emotion::getName).toList();
        List<String> symbolNames = symbols.stream().map(Symbol::getName).toList();
        List<String> obsidianTags = formatObsidianTags(tags);

        StringBuilder sb = new StringBuilder();
        sb.append("---\n");
        appendYamlField(sb, "id", entry.getId() != null ? entry.getId().toString() : null);
        appendYamlField(sb, "title", displayTitle);
        appendYamlField(sb, "type", entry.getEntryType() != null ? entry.getEntryType().name() : null);
        appendYamlField(sb, "status", entry.getEntryStatus() != null ? entry.getEntryStatus().name() : null);
        if (entry.getEntryType() == EntryType.DREAM && entry.getDreamSubtype() != null) {
            appendYamlField(sb, "subtype", entry.getDreamSubtype().name());
        }
        if (entry.getEntryType() == EntryType.DREAM && entry.getClarityLevel() != null) {
            sb.append("clarity: ").append(entry.getClarityLevel()).append('\n');
        }
        appendYamlField(sb, "occurred_at", entry.getOccurredAt() != null ? entry.getOccurredAt().toString() : null);
        appendYamlField(sb, "created_at", formatTimestamp(entry.getCreatedAt()));
        appendYamlField(sb, "updated_at", formatTimestamp(entry.getUpdatedAt()));
        appendYamlStringList(sb, "emotions", emotionNames);
        appendYamlStringList(sb, "symbols", symbolNames);
        appendYamlTagList(sb, "tags", obsidianTags);
        sb.append("---\n\n");

        sb.append("# ").append(displayTitle).append("\n\n");
        appendMetadataSummary(sb, entry, english);

        sb.append("\n## ").append(english ? "Descriptive Narrative" : "Relato Descritivo").append("\n\n");
        sb.append(entry.getRawNarrative() != null ? entry.getRawNarrative().trim() : "").append('\n');

        if (entry.getFreeAssociations() != null && !entry.getFreeAssociations().isBlank()) {
            sb.append("\n---\n\n");
            sb.append("## ").append(english ? "Free Associations" : "Associações Livres").append("\n\n");
            sb.append(entry.getFreeAssociations().trim()).append('\n');
        }

        if (!symbols.isEmpty() || !emotions.isEmpty() || !obsidianTags.isEmpty()) {
            sb.append("\n---\n\n");
            sb.append("## ").append(english ? "Connections" : "Conexões").append("\n");

            if (!symbols.isEmpty()) {
                sb.append("\n### ").append(english ? "Symbols" : "Símbolos").append("\n\n");
                for (Symbol symbol : symbols) {
                    SymbolCategory category = symbol.getCategoryId() != null
                            ? categoriesById.get(symbol.getCategoryId())
                            : null;
                    sb.append("- [[").append(sanitizeWikilinkTarget(symbol.getName())).append("]]");
                    if (category != null && category.getName() != null && !category.getName().isBlank()) {
                        sb.append(" (").append(category.getName()).append(')');
                    }
                    sb.append('\n');
                }
            }

            if (!emotions.isEmpty()) {
                sb.append("\n### ").append(english ? "Emotions" : "Emoções").append("\n\n");
                for (Emotion emotion : emotions) {
                    sb.append("- ").append(emotion.getName());
                    List<String> details = new ArrayList<>();
                    if (emotion.getColorHex() != null && !emotion.getColorHex().isBlank()) {
                        details.add(emotion.getColorHex());
                    }
                    if (emotion.getQuadrant() != null) {
                        details.add(emotion.getQuadrant().name());
                    }
                    if (emotion.getGlyph() != null && !emotion.getGlyph().isBlank()) {
                        details.add(emotion.getGlyph());
                    }
                    if (!details.isEmpty()) {
                        sb.append(" (").append(String.join(", ", details)).append(')');
                    }
                    sb.append('\n');
                }
            }

            if (!obsidianTags.isEmpty()) {
                sb.append("\n### Tags\n\n");
                for (String tag : obsidianTags) {
                    sb.append("- #").append(tag).append('\n');
                }
            }
        }

        return sb.toString();
    }

    public String formatSymbolNoteMarkdown(Symbol symbol, SymbolCategory category, Locale locale) {
        boolean english = isEnglish(locale);
        String categoryName = category != null ? category.getName() : null;

        StringBuilder sb = new StringBuilder();
        sb.append("---\n");
        appendYamlField(sb, "id", symbol.getId() != null ? symbol.getId().toString() : null);
        appendYamlField(sb, "name", symbol.getName());
        if (categoryName != null && !categoryName.isBlank()) {
            appendYamlField(sb, "category", categoryName);
        }
        appendYamlField(sb, "created_at", formatTimestamp(symbol.getCreatedAt()));
        appendYamlField(sb, "updated_at", formatTimestamp(symbol.getUpdatedAt()));
        sb.append("---\n\n");

        sb.append("# ").append(symbol.getName()).append("\n\n");
        if (categoryName != null && !categoryName.isBlank()) {
            sb.append("- **").append(english ? "Category" : "Categoria").append(":** ")
                    .append(categoryName).append('\n');
        }

        if (symbol.getPersonalNotes() != null && !symbol.getPersonalNotes().isBlank()) {
            sb.append("\n## ").append(english ? "Personal Notes" : "Notas Pessoais").append("\n\n");
            sb.append(symbol.getPersonalNotes().trim()).append('\n');
        }

        return sb.toString();
    }

    public String formatEmptyZipReadme(Locale locale) {
        if (isEnglish(locale)) {
            return """
                    # Oneiros Markdown Export

                    No entries matched the active filters at the time of this export.
                    """;
        }
        return """
                # Exportação Markdown do Oneiros

                Nenhuma entrada correspondeu aos filtros ativos no momento desta exportação.
                """;
    }

    public String escapeYamlScalar(String value) {
        if (value == null) {
            return "null";
        }
        String escaped = value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r\n", "\\n")
                .replace("\n", "\\n")
                .replace("\r", "\\n")
                .replace("\t", "\\t");
        return "\"" + escaped + "\"";
    }

    public String formatObsidianTag(String rawTag) {
        if (rawTag == null || rawTag.isBlank()) {
            return "tag";
        }
        String cleaned = rawTag.trim();
        while (cleaned.startsWith("#")) {
            cleaned = cleaned.substring(1).trim();
        }
        cleaned = cleaned.replaceAll("\\s+", "-");
        cleaned = cleaned.replaceAll("[^\\p{L}\\p{N}_/-]", "");
        cleaned = cleaned.replaceAll("-{2,}", "-");
        cleaned = cleaned.replaceAll("^[-/]+|[-/]+$", "");
        if (cleaned.isEmpty() || cleaned.chars().allMatch(Character::isDigit)) {
            return cleaned.isEmpty() ? "tag" : "tag-" + cleaned;
        }
        return cleaned.toLowerCase(Locale.ROOT);
    }

    private List<String> formatObsidianTags(List<Tag> tags) {
        Set<String> formatted = new LinkedHashSet<>();
        for (Tag tag : tags) {
            if (tag != null && tag.getName() != null && !tag.getName().isBlank()) {
                formatted.add(formatObsidianTag(tag.getName()));
            }
        }
        return List.copyOf(formatted);
    }

    private void appendMetadataSummary(StringBuilder sb, Entry entry, boolean english) {
        if (entry.getOccurredAt() != null) {
            sb.append("- **").append(english ? "Date" : "Data").append(":** ")
                    .append(entry.getOccurredAt()).append('\n');
        }
        if (entry.getEntryType() != null) {
            sb.append("- **").append(english ? "Type" : "Tipo").append(":** ")
                    .append(formatEntryTypeLabel(entry.getEntryType(), english)).append('\n');
        }
        if (entry.getEntryStatus() != null) {
            sb.append("- **").append(english ? "Status" : "Situação").append(":** ")
                    .append(formatEntryStatusLabel(entry.getEntryStatus(), english)).append('\n');
        }
        if (entry.getEntryType() == EntryType.DREAM && entry.getDreamSubtype() != null) {
            sb.append("- **").append(english ? "Subtype" : "Subtipo").append(":** ")
                    .append(formatDreamSubtypeLabel(entry.getDreamSubtype(), english)).append('\n');
        }
        if (entry.getEntryType() == EntryType.DREAM && entry.getClarityLevel() != null) {
            sb.append("- **").append(english ? "Clarity" : "Clareza").append(":** ")
                    .append(entry.getClarityLevel()).append("/5\n");
        }
    }

    private void appendYamlField(StringBuilder sb, String key, String value) {
        if (value == null) {
            sb.append(key).append(": null\n");
            return;
        }
        sb.append(key).append(": ").append(escapeYamlScalar(value)).append('\n');
    }

    private void appendYamlStringList(StringBuilder sb, String key, List<String> values) {
        if (values == null || values.isEmpty()) {
            sb.append(key).append(": []\n");
            return;
        }
        sb.append(key).append(":\n");
        for (String value : values) {
            sb.append("  - ").append(escapeYamlScalar(value)).append('\n');
        }
    }

    private void appendYamlTagList(StringBuilder sb, String key, List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            sb.append(key).append(": []\n");
            return;
        }
        sb.append(key).append(":\n");
        for (String tag : tags) {
            sb.append("  - ").append(tag).append('\n');
        }
    }

    private String resolveDisplayTitle(Entry entry, boolean english) {
        if (entry.getTitle() != null && !entry.getTitle().isBlank()) {
            return entry.getTitle().trim();
        }
        if (entry.getEntryType() == EntryType.REFLECTION) {
            return english ? "Untitled reflection" : "Reflexão sem título";
        }
        return english ? "Untitled dream" : "Sonho sem título";
    }

    private String buildEntrySlug(Entry entry, Locale locale) {
        boolean english = isEnglish(locale);
        String source = (entry.getTitle() != null && !entry.getTitle().isBlank())
                ? entry.getTitle()
                : resolveDefaultSlugSource(entry.getEntryType(), english);
        String slug = slugify(source);
        if (slug.isEmpty()) {
            return resolveDefaultSlugSource(entry.getEntryType(), english);
        }
        return slug;
    }

    private String resolveDefaultSlugSource(EntryType entryType, boolean english) {
        if (entryType == EntryType.REFLECTION) {
            return english ? "untitled-reflection" : "reflexao-sem-titulo";
        }
        return english ? "untitled-dream" : "sonho-sem-titulo";
    }

    private String slugify(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (normalized.length() > MAX_SLUG_LENGTH) {
            normalized = normalized.substring(0, MAX_SLUG_LENGTH).replaceAll("-+$", "");
        }
        return normalized;
    }

    private String sanitizeSymbolFilename(String name) {
        if (name == null || name.isBlank()) {
            return "symbol";
        }
        String cleaned = name.trim()
                .replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", " ")
                .replaceAll("\\s+", " ")
                .replaceAll("^\\.+|\\.+$", "")
                .trim();
        if (cleaned.length() > MAX_SYMBOL_FILENAME_LENGTH) {
            cleaned = cleaned.substring(0, MAX_SYMBOL_FILENAME_LENGTH).trim();
        }
        return cleaned.isEmpty() ? "symbol" : cleaned;
    }

    private String sanitizeWikilinkTarget(String name) {
        if (name == null || name.isBlank()) {
            return "symbol";
        }
        return name.trim()
                .replace("[", "")
                .replace("]", "")
                .replace("|", "-")
                .replace("\r", " ")
                .replace("\n", " ");
    }

    private String formatDatePrefix(LocalDate date) {
        return date != null ? date.toString() : "undated";
    }

    private String formatTimestamp(OffsetDateTime timestamp) {
        return timestamp != null ? timestamp.toString() : null;
    }

    private String extractShortId(UUID id) {
        if (id == null) {
            return "00000000";
        }
        return id.toString().replace("-", "").substring(0, 8);
    }

    private String formatEntryTypeLabel(EntryType entryType, boolean english) {
        return switch (entryType) {
            case DREAM -> english ? "Dream" : "Sonho";
            case REFLECTION -> english ? "Reflection" : "Reflexão";
        };
    }

    private String formatEntryStatusLabel(EntryStatus status, boolean english) {
        return switch (status) {
            case DRAFT -> english ? "Draft" : "Rascunho";
            case PUBLISHED -> english ? "Published" : "Publicado";
        };
    }

    private String formatDreamSubtypeLabel(DreamSubtype subtype, boolean english) {
        return switch (subtype) {
            case COMMON -> english ? "Common" : "Comum";
            case RECURRENT -> english ? "Recurrent" : "Recorrente";
            case LUCID -> english ? "Lucid" : "Lúcido";
            case NIGHTMARE -> english ? "Nightmare" : "Pesadelo";
            case FRAGMENT -> english ? "Fragment" : "Fragmento";
        };
    }

    private boolean isEnglish(Locale locale) {
        return locale != null && "en".equalsIgnoreCase(locale.getLanguage());
    }
}
