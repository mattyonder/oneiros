package com.oneiros.entry;

import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;

public record EntryFilter(
        String query,
        EntryType entryType,
        DreamSubtype dreamSubtype,
        UUID symbolId,
        UUID categoryId,
        UUID emotionId,
        UUID tagId,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,
        EntryStatus status
) {

    public EntryFilter(
            String query,
            EntryType entryType,
            DreamSubtype dreamSubtype,
            UUID symbolId,
            UUID categoryId,
            UUID emotionId,
            UUID tagId,
            LocalDate startDate,
            LocalDate endDate
    ) {
        this(query, entryType, dreamSubtype, symbolId, categoryId, emotionId, tagId, startDate, endDate, null);
    }

    public static EntryFilter empty() {
        return new EntryFilter(null, null, null, null, null, null, null, null, null, null);
    }

    public EntryFilter normalized() {
        String normalizedQuery = query == null || query.isBlank() ? null : query.trim();
        return new EntryFilter(
                normalizedQuery,
                entryType,
                dreamSubtype,
                symbolId,
                categoryId,
                emotionId,
                tagId,
                startDate,
                endDate,
                status
        );
    }
}
