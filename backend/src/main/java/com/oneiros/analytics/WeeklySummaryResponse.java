package com.oneiros.analytics;

import com.oneiros.emotion.EmotionQuadrant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class WeeklySummaryResponse {

    LocalDate startDate;
    LocalDate endDate;
    long totalEntries;
    long dreamCount;
    long reflectionCount;
    long draftCount;
    long recallLogCount;
    long activeDaysCount;
    Double averageClarity;
    long previousWeekTotalEntries;
    long entriesDelta;
    long previousWeekActiveDays;
    long previousWeekRecallLogs;
    List<WeeklySymbolItem> topSymbols;
    List<WeeklyEmotionItem> topEmotions;
    List<WeeklyTagItem> topTags;
    List<QuadrantDistributionItem> quadrants;
    long unassignedEmotionCount;
    List<WeeklyRecurrenceItem> recurrences;

    @Value
    @Builder
    public static class WeeklySymbolItem {

        UUID id;
        String name;
        String categoryName;
        long occurrenceCount;
    }

    @Value
    @Builder
    public static class WeeklyEmotionItem {

        UUID id;
        String name;
        String colorHex;
        String glyph;
        EmotionQuadrant quadrant;
        long occurrenceCount;
    }

    @Value
    @Builder
    public static class WeeklyTagItem {

        UUID id;
        String name;
        long occurrenceCount;
    }

    @Value
    @Builder
    public static class WeeklyRecurrenceItem {

        String itemType;
        UUID referenceId;
        String name;
        String categoryName;
        String colorHex;
        String glyph;
        EmotionQuadrant quadrant;
        long occurrenceCount;
    }
}
