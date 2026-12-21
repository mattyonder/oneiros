package com.oneiros.analytics;

import com.oneiros.emotion.EmotionQuadrant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class DreamClimateResponse {

    String month;
    LocalDate startDate;
    LocalDate endDate;
    long totalEntries;
    long totalDreamEntries;
    long totalReflectionEntries;
    long totalRecallLogs;
    long activeDays;
    List<ClimateDayItem> days;
    List<QuadrantDistributionItem> quadrantDistribution;
    long unassignedEmotionCount;

    @Value
    @Builder
    public static class ClimateDayItem {

        LocalDate date;
        long entryCount;
        boolean hasRecallLog;
        EmotionQuadrant dominantQuadrant;
        ClimateEmotionItem dominantEmotion;
        Map<EmotionQuadrant, Long> quadrantCounts;
        List<ClimateEmotionItem> emotions;
    }

    @Value
    @Builder
    public static class ClimateEmotionItem {

        UUID id;
        String name;
        String colorHex;
        String glyph;
        EmotionQuadrant quadrant;
        long occurrenceCount;
    }
}
