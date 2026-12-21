package com.oneiros.export;

import com.oneiros.emotion.Emotion;
import com.oneiros.entry.Entry;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.tag.Tag;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DossierDocumentData {

    private final String userName;
    private final LocalDate generatedDate;
    private final DossierExportFilter filter;
    private final long totalEntries;
    private final long dreamCount;
    private final long reflectionCount;
    private final long draftCount;
    private final long recallLogsCount;
    private final Double averageDreamClarity;
    private final LocalDate firstOccurredAt;
    private final LocalDate lastOccurredAt;
    private final List<DossierSubtypeCountProjection> dreamSubtypes;
    private final List<DossierRankingProjection> topSymbols;
    private final List<DossierRankingProjection> topEmotions;
    private final List<DossierRankingProjection> topTags;
    private final List<DossierEntryItem> entries;

    @Getter
    @Builder
    public static class DossierEntryItem {

        private final Entry entry;
        private final List<Symbol> symbols;
        private final Map<UUID, SymbolCategory> categoriesById;
        private final List<Emotion> emotions;
        private final List<Tag> tags;
    }
}
