package com.oneiros.export;

import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.EntryFilter;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;

public record ExportEntriesFilter(
        String q,
        String query,
        EntryType entryType,
        EntryStatus entryStatus,
        EntryStatus status,
        DreamSubtype dreamSubtype,
        UUID symbolId,
        UUID categoryId,
        UUID emotionId,
        UUID tagId,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
) {

    public static ExportEntriesFilter empty() {
        return new ExportEntriesFilter(null, null, null, null, null, null, null, null, null, null, null, null);
    }

    public EntryFilter toEntryFilter() {
        String effectiveQuery = (q != null && !q.isBlank()) ? q : query;
        EntryStatus effectiveStatus = entryStatus != null ? entryStatus : status;
        return new EntryFilter(
                effectiveQuery,
                entryType,
                dreamSubtype,
                symbolId,
                categoryId,
                emotionId,
                tagId,
                startDate,
                endDate,
                effectiveStatus
        ).normalized();
    }
}
