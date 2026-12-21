package com.oneiros.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.emotion.EmotionQuadrant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RetentionAnalyticsServiceTest {

    @Mock
    private AnalyticsRepository analyticsRepository;

    @Mock
    private RetentionAnalyticsRepository retentionAnalyticsRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void getDreamClimateShouldAggregateDailyActivityQuadrantsAndEmotionsWithIncludeDrafts() {
        UUID userId = UUID.randomUUID();
        UUID serenityId = UUID.randomUUID();
        UUID wonderId = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);
        LocalDate day10 = LocalDate.of(2026, 12, 10);
        LocalDate day12 = LocalDate.of(2026, 12, 12);

        when(retentionAnalyticsRepository.findMonthlyOverview(userId, start, end, true))
                .thenReturn(climateOverview(3, 2, 1, 1, 2));
        when(retentionAnalyticsRepository.findDailyClimateActivity(userId, start, end, true))
                .thenReturn(List.of(
                        climateDay(
                                day10,
                                2,
                                false,
                                "LOW_ENERGY_POSITIVE",
                                serenityId,
                                "Serenidade",
                                "#67C9B1",
                                "circle",
                                "LOW_ENERGY_POSITIVE",
                                2L,
                                1,
                                0,
                                0,
                                2
                        ),
                        climateDay(day12, 0, true, null, null, null, null, null, null, null, 0, 0, 0, 0)
                ));
        when(retentionAnalyticsRepository.findDailyEmotions(userId, start, end, true))
                .thenReturn(List.of(
                        dayEmotion(day10, serenityId, "Serenidade", "#67C9B1", "circle", "LOW_ENERGY_POSITIVE", 2),
                        dayEmotion(day10, wonderId, "Assombro", "#ECBC5E", "star", "HIGH_ENERGY_POSITIVE", 1)
                ));
        when(retentionAnalyticsRepository.findQuadrantDistribution(userId, start, end, true))
                .thenReturn(List.of(
                        quadrantCount("LOW_ENERGY_POSITIVE", 2),
                        quadrantCount("HIGH_ENERGY_POSITIVE", 1),
                        quadrantCount("UNASSIGNED", 1)
                ));

        DreamClimateResponse response = analyticsService.getDreamClimate(
                userId,
                new DreamClimateFilter("2026-12", true)
        );

        assertThat(response.getMonth()).isEqualTo("2026-12");
        assertThat(response.getStartDate()).isEqualTo(start);
        assertThat(response.getEndDate()).isEqualTo(end);
        assertThat(response.getTotalEntries()).isEqualTo(3);
        assertThat(response.getTotalDreamEntries()).isEqualTo(2);
        assertThat(response.getTotalReflectionEntries()).isEqualTo(1);
        assertThat(response.getTotalRecallLogs()).isEqualTo(1);
        assertThat(response.getActiveDays()).isEqualTo(2);
        assertThat(response.getUnassignedEmotionCount()).isEqualTo(1);

        assertThat(response.getDays()).hasSize(2);
        DreamClimateResponse.ClimateDayItem firstDay = response.getDays().getFirst();
        assertThat(firstDay.getDominantQuadrant()).isEqualTo(EmotionQuadrant.LOW_ENERGY_POSITIVE);
        assertThat(firstDay.getDominantEmotion().getName()).isEqualTo("Serenidade");
        assertThat(firstDay.getDominantEmotion().getGlyph()).isEqualTo("circle");
        assertThat(firstDay.getEmotions()).hasSize(2);
        assertThat(firstDay.getQuadrantCounts().get(EmotionQuadrant.LOW_ENERGY_POSITIVE)).isEqualTo(2L);

        DreamClimateResponse.ClimateDayItem recallOnlyDay = response.getDays().get(1);
        assertThat(recallOnlyDay.getEntryCount()).isZero();
        assertThat(recallOnlyDay.isHasRecallLog()).isTrue();
        assertThat(recallOnlyDay.getDominantQuadrant()).isNull();

        assertThat(response.getQuadrantDistribution()).hasSize(4);
        assertThat(response.getQuadrantDistribution().stream()
                .filter(q -> q.getQuadrant() == EmotionQuadrant.LOW_ENERGY_POSITIVE)
                .findFirst()
                .orElseThrow()
                .getPercentage()).isEqualTo(66.67);
    }

    @Test
    void getDreamClimateShouldRejectInvalidMonthFormat() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> analyticsService.getDreamClimate(userId, new DreamClimateFilter("2026-13", false)))
                .isInstanceOf(FieldValidationException.class);
        assertThatThrownBy(() -> analyticsService.getDreamClimate(userId, new DreamClimateFilter("12/2026", false)))
                .isInstanceOf(FieldValidationException.class);
    }

    @Test
    void getDreamClimateShouldHandleEmptyMonthWithoutDivisionByZero() {
        UUID userId = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 11, 1);
        LocalDate end = LocalDate.of(2026, 11, 30);

        when(retentionAnalyticsRepository.findMonthlyOverview(userId, start, end, false))
                .thenReturn(climateOverview(0, 0, 0, 0, 0));
        when(retentionAnalyticsRepository.findDailyClimateActivity(userId, start, end, false))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findDailyEmotions(userId, start, end, false))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findQuadrantDistribution(userId, start, end, false))
                .thenReturn(List.of());

        DreamClimateResponse response = analyticsService.getDreamClimate(
                userId,
                new DreamClimateFilter("2026-11", false)
        );

        assertThat(response.getTotalEntries()).isZero();
        assertThat(response.getActiveDays()).isZero();
        assertThat(response.getDays()).isEmpty();
        assertThat(response.getQuadrantDistribution()).hasSize(4);
        assertThat(response.getQuadrantDistribution()).allSatisfy(item -> {
            assertThat(item.getOccurrenceCount()).isZero();
            assertThat(item.getPercentage()).isEqualTo(0.0);
        });
    }

    @Test
    void getWeeklySummaryShouldNormalizeIsoWeekComputeDeltasRankingsAndObjectiveRecurrences() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        LocalDate inputThursday = LocalDate.of(2026, 12, 17);
        LocalDate expectedStart = LocalDate.of(2026, 12, 14);
        LocalDate expectedEnd = LocalDate.of(2026, 12, 20);
        LocalDate prevStart = LocalDate.of(2026, 12, 7);
        LocalDate prevEnd = LocalDate.of(2026, 12, 13);

        when(retentionAnalyticsRepository.findWeeklyOverview(userId, expectedStart, expectedEnd, prevStart, prevEnd, false))
                .thenReturn(weeklyOverview(5, 4, 1, 0, 2, 6, 4.25, 3, 4, 1));
        when(retentionAnalyticsRepository.findWeeklyTopSymbols(
                userId, expectedStart, expectedEnd, false, AnalyticsService.WEEKLY_RANKING_LIMIT
        )).thenReturn(List.of(ranking(symbolId, "Oceano", 3, "Natureza")));
        when(retentionAnalyticsRepository.findWeeklyTopEmotions(
                userId, expectedStart, expectedEnd, false, AnalyticsService.WEEKLY_RANKING_LIMIT
        )).thenReturn(List.of(weeklyEmotion(emotionId, "Serenidade", "#67C9B1", "circle", "LOW_ENERGY_POSITIVE", 2)));
        when(retentionAnalyticsRepository.findWeeklyTopTags(
                userId, expectedStart, expectedEnd, false, AnalyticsService.WEEKLY_RANKING_LIMIT
        )).thenReturn(List.of(ranking(tagId, "Noturno", 2, null)));
        when(retentionAnalyticsRepository.findQuadrantDistribution(userId, expectedStart, expectedEnd, false))
                .thenReturn(List.of(quadrantCount("LOW_ENERGY_POSITIVE", 2)));
        when(retentionAnalyticsRepository.findWeeklyRecurrences(
                userId,
                expectedStart,
                expectedEnd,
                false,
                AnalyticsService.WEEKLY_RECURRENCE_MIN_OCCURRENCES,
                AnalyticsService.WEEKLY_RECURRENCE_LIMIT
        )).thenReturn(List.of(
                recurrence("SYMBOL", symbolId, "Oceano", "Natureza", null, null, null, 3),
                recurrence("EMOTION", emotionId, "Serenidade", null, "#67C9B1", "circle", "LOW_ENERGY_POSITIVE", 2)
        ));

        WeeklySummaryResponse response = analyticsService.getWeeklySummary(
                userId,
                new WeeklySummaryFilter(inputThursday, false)
        );

        assertThat(response.getStartDate()).isEqualTo(expectedStart);
        assertThat(response.getEndDate()).isEqualTo(expectedEnd);
        assertThat(response.getTotalEntries()).isEqualTo(5);
        assertThat(response.getDreamCount()).isEqualTo(4);
        assertThat(response.getReflectionCount()).isEqualTo(1);
        assertThat(response.getRecallLogCount()).isEqualTo(2);
        assertThat(response.getActiveDaysCount()).isEqualTo(6);
        assertThat(response.getAverageClarity()).isEqualTo(4.3);
        assertThat(response.getPreviousWeekTotalEntries()).isEqualTo(3);
        assertThat(response.getEntriesDelta()).isEqualTo(2);
        assertThat(response.getPreviousWeekActiveDays()).isEqualTo(4);
        assertThat(response.getPreviousWeekRecallLogs()).isEqualTo(1);
        assertThat(response.getTopSymbols()).hasSize(1);
        assertThat(response.getTopEmotions()).hasSize(1);
        assertThat(response.getTopTags()).hasSize(1);
        assertThat(response.getRecurrences()).hasSize(2);
        verify(retentionAnalyticsRepository).findWeeklyOverview(
                eq(userId),
                eq(expectedStart),
                eq(expectedEnd),
                eq(prevStart),
                eq(prevEnd),
                eq(false)
        );
    }

    @Test
    void getWeeklySummaryShouldHandleEmptyWeekGracefully() {
        UUID userId = UUID.randomUUID();
        LocalDate weekStart = LocalDate.of(2026, 12, 14);

        when(retentionAnalyticsRepository.findWeeklyOverview(
                eq(userId), any(), any(), any(), any(), anyBoolean()
        )).thenReturn(weeklyOverview(0, 0, 0, 0, 0, 0, null, 0, 0, 0));
        when(retentionAnalyticsRepository.findWeeklyTopSymbols(eq(userId), any(), any(), anyBoolean(), eq(5)))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findWeeklyTopEmotions(eq(userId), any(), any(), anyBoolean(), eq(5)))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findWeeklyTopTags(eq(userId), any(), any(), anyBoolean(), eq(5)))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findQuadrantDistribution(eq(userId), any(), any(), anyBoolean()))
                .thenReturn(List.of());
        when(retentionAnalyticsRepository.findWeeklyRecurrences(eq(userId), any(), any(), anyBoolean(), eq(2), eq(8)))
                .thenReturn(List.of());

        WeeklySummaryResponse response = analyticsService.getWeeklySummary(
                userId,
                new WeeklySummaryFilter(weekStart, true)
        );

        assertThat(response.getTotalEntries()).isZero();
        assertThat(response.getAverageClarity()).isNull();
        assertThat(response.getEntriesDelta()).isZero();
        assertThat(response.getRecurrences()).isEmpty();
        assertThat(response.getQuadrants()).hasSize(4);
    }

    private ClimateOverviewProjection climateOverview(
            long total,
            long dreams,
            long reflections,
            long recalls,
            long activeDays
    ) {
        return new ClimateOverviewProjection() {
            @Override
            public long getTotalEntries() {
                return total;
            }

            @Override
            public long getTotalDreamEntries() {
                return dreams;
            }

            @Override
            public long getTotalReflectionEntries() {
                return reflections;
            }

            @Override
            public long getTotalRecallLogs() {
                return recalls;
            }

            @Override
            public long getActiveDays() {
                return activeDays;
            }
        };
    }

    private ClimateDayProjection climateDay(
            LocalDate date,
            long entryCount,
            boolean hasRecallLog,
            String dominantQuadrant,
            UUID dominantEmotionId,
            String dominantEmotionName,
            String dominantEmotionColorHex,
            String dominantEmotionGlyph,
            String dominantEmotionQuadrant,
            Long dominantEmotionCount,
            long q1,
            long q2,
            long q3,
            long q4
    ) {
        return new ClimateDayProjection() {
            @Override
            public LocalDate getActivityDate() {
                return date;
            }

            @Override
            public long getEntryCount() {
                return entryCount;
            }

            @Override
            public boolean getHasRecallLog() {
                return hasRecallLog;
            }

            @Override
            public String getDominantQuadrant() {
                return dominantQuadrant;
            }

            @Override
            public UUID getDominantEmotionId() {
                return dominantEmotionId;
            }

            @Override
            public String getDominantEmotionName() {
                return dominantEmotionName;
            }

            @Override
            public String getDominantEmotionColorHex() {
                return dominantEmotionColorHex;
            }

            @Override
            public String getDominantEmotionGlyph() {
                return dominantEmotionGlyph;
            }

            @Override
            public String getDominantEmotionQuadrant() {
                return dominantEmotionQuadrant;
            }

            @Override
            public Long getDominantEmotionCount() {
                return dominantEmotionCount;
            }

            @Override
            public long getHighEnergyPositiveCount() {
                return q1;
            }

            @Override
            public long getHighEnergyNegativeCount() {
                return q2;
            }

            @Override
            public long getLowEnergyNegativeCount() {
                return q3;
            }

            @Override
            public long getLowEnergyPositiveCount() {
                return q4;
            }
        };
    }

    private ClimateDayEmotionProjection dayEmotion(
            LocalDate date,
            UUID id,
            String name,
            String colorHex,
            String glyph,
            String quadrant,
            long count
    ) {
        return new ClimateDayEmotionProjection() {
            @Override
            public LocalDate getActivityDate() {
                return date;
            }

            @Override
            public UUID getEmotionId() {
                return id;
            }

            @Override
            public String getName() {
                return name;
            }

            @Override
            public String getColorHex() {
                return colorHex;
            }

            @Override
            public String getGlyph() {
                return glyph;
            }

            @Override
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
    }

    private QuadrantCountProjection quadrantCount(String quadrant, long count) {
        return new QuadrantCountProjection() {
            @Override
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
    }

    private WeeklyOverviewProjection weeklyOverview(
            long totalEntries,
            long dreamCount,
            long reflectionCount,
            long draftCount,
            long recallLogCount,
            long activeDaysCount,
            Double averageClarity,
            long previousWeekTotalEntries,
            long previousWeekActiveDays,
            long previousWeekRecallLogs
    ) {
        return new WeeklyOverviewProjection() {
            @Override
            public long getTotalEntries() {
                return totalEntries;
            }

            @Override
            public long getDreamCount() {
                return dreamCount;
            }

            @Override
            public long getReflectionCount() {
                return reflectionCount;
            }

            @Override
            public long getDraftCount() {
                return draftCount;
            }

            @Override
            public long getRecallLogCount() {
                return recallLogCount;
            }

            @Override
            public long getActiveDaysCount() {
                return activeDaysCount;
            }

            @Override
            public Double getAverageClarity() {
                return averageClarity;
            }

            @Override
            public long getPreviousWeekTotalEntries() {
                return previousWeekTotalEntries;
            }

            @Override
            public long getPreviousWeekActiveDays() {
                return previousWeekActiveDays;
            }

            @Override
            public long getPreviousWeekRecallLogs() {
                return previousWeekRecallLogs;
            }
        };
    }

    private RankingItemProjection ranking(UUID id, String name, long count, String categoryName) {
        return new RankingItemProjection() {
            @Override
            public UUID getId() {
                return id;
            }

            @Override
            public String getName() {
                return name;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }

            @Override
            public String getColorHex() {
                return null;
            }

            @Override
            public String getCategoryName() {
                return categoryName;
            }
        };
    }

    private WeeklyEmotionRankingProjection weeklyEmotion(
            UUID id,
            String name,
            String colorHex,
            String glyph,
            String quadrant,
            long count
    ) {
        return new WeeklyEmotionRankingProjection() {
            @Override
            public UUID getId() {
                return id;
            }

            @Override
            public String getName() {
                return name;
            }

            @Override
            public String getColorHex() {
                return colorHex;
            }

            @Override
            public String getGlyph() {
                return glyph;
            }

            @Override
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
    }

    private WeeklyRecurrenceProjection recurrence(
            String itemType,
            UUID refId,
            String name,
            String categoryName,
            String colorHex,
            String glyph,
            String quadrant,
            long count
    ) {
        return new WeeklyRecurrenceProjection() {
            @Override
            public String getItemType() {
                return itemType;
            }

            @Override
            public UUID getReferenceId() {
                return refId;
            }

            @Override
            public String getName() {
                return name;
            }

            @Override
            public String getCategoryName() {
                return categoryName;
            }

            @Override
            public String getColorHex() {
                return colorHex;
            }

            @Override
            public String getGlyph() {
                return glyph;
            }

            @Override
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }
        };
    }
}
