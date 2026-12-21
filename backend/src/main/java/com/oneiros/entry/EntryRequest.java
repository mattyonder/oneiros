package com.oneiros.entry;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record EntryRequest(
        @Size(max = 200, message = "{validation.entry.title.size}")
        String title,

        @NotNull(message = "{validation.entry.entryType.notNull}")
        EntryType entryType,

        DreamSubtype dreamSubtype,

        @Min(value = 1, message = "{validation.entry.clarityLevel.range}")
        @Max(value = 5, message = "{validation.entry.clarityLevel.range}")
        Integer clarityLevel,

        @NotNull(message = "{validation.entry.occurredAt.notNull}")
        LocalDate occurredAt,

        @NotBlank(message = "{validation.entry.rawNarrative.notBlank}")
        String rawNarrative,

        String freeAssociations,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> symbolIds,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> emotionIds,

        List<@NotNull(message = "{validation.entry.itemId.notNull}") UUID> tagIds,

        EntryStatus entryStatus,

        Long version
) {

    public EntryRequest(
            String title,
            EntryType entryType,
            DreamSubtype dreamSubtype,
            Integer clarityLevel,
            LocalDate occurredAt,
            String rawNarrative,
            String freeAssociations,
            List<UUID> symbolIds,
            List<UUID> emotionIds,
            List<UUID> tagIds
    ) {
        this(
                title,
                entryType,
                dreamSubtype,
                clarityLevel,
                occurredAt,
                rawNarrative,
                freeAssociations,
                symbolIds,
                emotionIds,
                tagIds,
                null,
                null
        );
    }
}
