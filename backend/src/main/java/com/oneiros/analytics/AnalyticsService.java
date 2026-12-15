package com.oneiros.analytics;

import com.oneiros.common.exception.FieldValidationException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    static final int DEFAULT_RANKING_LIMIT = 10;

    private final AnalyticsRepository analyticsRepository;

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getSummary(UUID userId, AnalyticsFilter filter) {
        AnalyticsFilter normalizedFilter = (filter != null ? filter : AnalyticsFilter.empty()).normalized();
        validateDateRange(normalizedFilter.startDate(), normalizedFilter.endDate());

        EntryTotalsProjection totals = analyticsRepository.findEntryTotals(userId, normalizedFilter);
        long totalEntries = totals != null ? totals.getTotalEntries() : 0L;
        long dreamCount = totals != null ? totals.getDreamCount() : 0L;
        long reflectionCount = totals != null ? totals.getReflectionCount() : 0L;

        List<RankingItemResponse> topSymbols = analyticsRepository
                .findTopSymbols(userId, normalizedFilter, DEFAULT_RANKING_LIMIT)
                .stream()
                .map(RankingItemResponse::from)
                .toList();

        List<RankingItemResponse> topEmotions = analyticsRepository
                .findTopEmotions(userId, normalizedFilter, DEFAULT_RANKING_LIMIT)
                .stream()
                .map(RankingItemResponse::from)
                .toList();

        List<RankingItemResponse> topTags = analyticsRepository
                .findTopTags(userId, normalizedFilter, DEFAULT_RANKING_LIMIT)
                .stream()
                .map(RankingItemResponse::from)
                .toList();

        List<TimelinePointResponse> timeline = analyticsRepository
                .findTimeline(userId, normalizedFilter)
                .stream()
                .map(TimelinePointResponse::from)
                .toList();

        return new AnalyticsSummaryResponse(
                totalEntries,
                dreamCount,
                reflectionCount,
                calculatePercentage(dreamCount, totalEntries),
                calculatePercentage(reflectionCount, totalEntries),
                topSymbols,
                topEmotions,
                topTags,
                normalizedFilter.period(),
                timeline
        );
    }

    @Transactional(readOnly = true)
    public CooccurrenceGraphResponse getGraph(UUID userId, AnalyticsFilter filter) {
        AnalyticsFilter normalizedFilter = (filter != null ? filter : AnalyticsFilter.empty()).normalized();
        validateDateRange(normalizedFilter.startDate(), normalizedFilter.endDate());

        List<GraphNodeResponse> nodes = analyticsRepository.findGraphNodes(userId, normalizedFilter)
                .stream()
                .map(GraphNodeResponse::from)
                .toList();

        List<GraphEdgeResponse> edges = analyticsRepository.findGraphEdges(userId, normalizedFilter)
                .stream()
                .map(GraphEdgeResponse::from)
                .toList();

        return new CooccurrenceGraphResponse(nodes, edges);
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }

    private double calculatePercentage(long count, long total) {
        if (total <= 0L) {
            return 0.0;
        }
        return Math.round((count * 10000.0) / total) / 100.0;
    }
}
