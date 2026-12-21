package com.oneiros.entry;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record EntryResponse(
        UUID id,
        String title,
        EntryType entryType,
        DreamSubtype dreamSubtype,
        Integer clarityLevel,
        EntryStatus entryStatus,
        Long version,
        LocalDate occurredAt,
        String rawNarrative,
        String freeAssociations,
        List<EntrySymbolResponse> symbols,
        List<EntryEmotionResponse> emotions,
        List<EntryTagResponse> tags,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static EntryResponse from(
            Entry entry,
            List<EntrySymbolResponse> symbols,
            List<EntryEmotionResponse> emotions,
            List<EntryTagResponse> tags
    ) {
        return new EntryResponse(
                entry.getId(),
                entry.getTitle(),
                entry.getEntryType(),
                entry.getDreamSubtype(),
                entry.getClarityLevel(),
                entry.getEntryStatus(),
                entry.getVersion(),
                entry.getOccurredAt(),
                entry.getRawNarrative(),
                entry.getFreeAssociations(),
                symbols,
                emotions,
                tags,
                entry.getCreatedAt(),
                entry.getUpdatedAt()
        );
    }
}
