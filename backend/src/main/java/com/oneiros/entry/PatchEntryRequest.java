package com.oneiros.entry;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record PatchEntryRequest(
        @Size(max = 200, message = "{validation.entry.title.size}")
        String title,

        EntryType entryType,

        DreamSubtype dreamSubtype,

        @Min(value = 1, message = "{validation.entry.clarityLevel.range}")
        @Max(value = 5, message = "{validation.entry.clarityLevel.range}")
        Integer clarityLevel,

        EntryStatus entryStatus,

        LocalDate occurredAt,

        String rawNarrative,

        String freeAssociations,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> symbolIds,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> emotionIds,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> tagIds,

        Long version
) {
}
