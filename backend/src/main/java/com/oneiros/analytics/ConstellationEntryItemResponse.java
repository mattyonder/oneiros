package com.oneiros.analytics;

import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ConstellationEntryItemResponse {

    UUID id;
    String title;
    LocalDate occurredAt;
    EntryType entryType;
    EntryStatus entryStatus;
    String excerpt;
    List<String> symbols;
    List<EntryEmotionBadge> emotions;
    List<String> tags;

    @Value
    @Builder
    public static class EntryEmotionBadge {

        UUID id;
        String name;
        String colorHex;
        EmotionQuadrant quadrant;
        String glyph;
    }
}
