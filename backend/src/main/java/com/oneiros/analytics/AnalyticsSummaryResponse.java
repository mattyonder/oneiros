package com.oneiros.analytics;

import java.util.List;

public record AnalyticsSummaryResponse(
        long totalEntries,
        long dreamCount,
        long reflectionCount,
        double dreamPercentage,
        double reflectionPercentage,
        List<RankingItemResponse> topSymbols,
        List<RankingItemResponse> topEmotions,
        List<RankingItemResponse> topTags,
        TimelinePeriod timelinePeriod,
        List<TimelinePointResponse> timeline
) {
}
