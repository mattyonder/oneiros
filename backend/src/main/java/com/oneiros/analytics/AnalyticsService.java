package com.oneiros.analytics;

import com.oneiros.common.exception.ConstellationNodeNotFoundException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryLinkProjection;
import com.oneiros.entry.EntryRepository;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbol.SymbolRepository;
import com.oneiros.tag.Tag;
import com.oneiros.tag.TagRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    static final int DEFAULT_RANKING_LIMIT = 10;
    static final int WEEKLY_RANKING_LIMIT = 5;
    static final int WEEKLY_RECURRENCE_MIN_OCCURRENCES = 2;
    static final int WEEKLY_RECURRENCE_LIMIT = 8;
    static final int CONSTELLATION_CATALOG_LIMIT = 100;
    private static final int ENTRY_EXCERPT_MAX_LENGTH = 180;
    private static final Comparator<String> NAME_COMPARATOR = String.CASE_INSENSITIVE_ORDER.thenComparing(
            Comparator.naturalOrder()
    );

    private final AnalyticsRepository analyticsRepository;
    private final RetentionAnalyticsRepository retentionAnalyticsRepository;
    private final ConstellationRepository constellationRepository;
    private final EntryRepository entryRepository;
    private final SymbolRepository symbolRepository;
    private final EmotionRepository emotionRepository;
    private final TagRepository tagRepository;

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

    @Transactional(readOnly = true)
    public ConstellationGraphResponse getConstellation(UUID userId, ConstellationGraphFilter filter) {
        ConstellationGraphFilter effectiveFilter = filter != null ? filter : ConstellationGraphFilter.empty();
        effectiveFilter.validate();

        int depth = effectiveFilter.effectiveDepth();
        int minFrequency = effectiveFilter.effectiveMinFrequency();
        int limit = effectiveFilter.effectiveLimit();
        boolean includeDrafts = effectiveFilter.effectiveIncludeDrafts();
        LocalDate startDate = effectiveFilter.startDate();
        LocalDate endDate = effectiveFilter.endDate();

        List<ConstellationNodeProjection> catalogProjections = constellationRepository.findAvailableNodes(
                userId,
                startDate,
                endDate,
                includeDrafts,
                CONSTELLATION_CATALOG_LIMIT
        );
        List<ConstellationGraphResponse.ConstellationNodeItem> availableNodes = catalogProjections.stream()
                .map(node -> mapNodeProjection(node, 0, node.getOccurrenceCount()))
                .toList();

        ConstellationNodeProjection centerProjection;
        if (effectiveFilter.hasCenter()) {
            centerProjection = constellationRepository.findNodeDetails(
                            userId,
                            effectiveFilter.centerType().name(),
                            effectiveFilter.centerId(),
                            startDate,
                            endDate,
                            includeDrafts
                    )
                    .orElseThrow(ConstellationNodeNotFoundException::new);
        } else {
            if (catalogProjections.isEmpty()) {
                return ConstellationGraphResponse.builder()
                        .center(null)
                        .depth(depth)
                        .minFrequency(minFrequency)
                        .limit(limit)
                        .availableNodes(List.of())
                        .nodes(List.of())
                        .edges(List.of())
                        .build();
            }
            centerProjection = catalogProjections.getFirst();
        }

        ConstellationGraphResponse.ConstellationNodeItem centerNode = mapNodeProjection(
                centerProjection,
                0,
                centerProjection.getOccurrenceCount()
        );

        List<ConstellationNeighborProjection> neighborProjections = constellationRepository.findEgoNeighbors(
                userId,
                centerNode.getNodeType().name(),
                centerNode.getReferenceId(),
                depth,
                minFrequency,
                startDate,
                endDate,
                includeDrafts,
                limit
        );

        List<ConstellationGraphResponse.ConstellationNodeItem> nodes = new ArrayList<>();
        nodes.add(centerNode);
        for (ConstellationNeighborProjection neighbor : neighborProjections) {
            nodes.add(mapNeighborProjection(neighbor));
        }

        List<ConstellationGraphResponse.ConstellationEdgeItem> edges = List.of();
        if (nodes.size() > 1) {
            List<UUID> nodeIds = nodes.stream()
                    .map(ConstellationGraphResponse.ConstellationNodeItem::getReferenceId)
                    .toList();
            edges = constellationRepository.findEgoEdges(
                            userId,
                            centerNode.getNodeType().name(),
                            centerNode.getReferenceId(),
                            minFrequency,
                            startDate,
                            endDate,
                            includeDrafts,
                            nodeIds
                    )
                    .stream()
                    .map(this::mapEdgeProjection)
                    .toList();
        }

        return ConstellationGraphResponse.builder()
                .center(centerNode)
                .depth(depth)
                .minFrequency(minFrequency)
                .limit(limit)
                .availableNodes(availableNodes)
                .nodes(nodes)
                .edges(edges)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ConstellationEntryItemResponse> getGraphEntries(UUID userId, ConstellationEntriesFilter filter) {
        if (filter == null) {
            throw new FieldValidationException("nodeId", "analytics.error.nodeRequired");
        }
        filter.validate();

        boolean includeDrafts = filter.effectiveIncludeDrafts();
        LocalDate startDate = filter.startDate();
        LocalDate endDate = filter.endDate();

        constellationRepository.findNodeDetails(
                        userId,
                        filter.nodeType().name(),
                        filter.nodeId(),
                        startDate,
                        endDate,
                        includeDrafts
                )
                .orElseThrow(ConstellationNodeNotFoundException::new);

        if (filter.hasConnectedNode()) {
            constellationRepository.findNodeDetails(
                            userId,
                            filter.connectedNodeType().name(),
                            filter.connectedNodeId(),
                            startDate,
                            endDate,
                            includeDrafts
                    )
                    .orElseThrow(ConstellationNodeNotFoundException::new);
        }

        List<Entry> entries = constellationRepository.findLinkedEntries(
                userId,
                filter.nodeType().name(),
                filter.nodeId(),
                filter.hasConnectedNode() ? filter.connectedNodeType().name() : null,
                filter.hasConnectedNode() ? filter.connectedNodeId() : null,
                startDate,
                endDate,
                includeDrafts,
                filter.effectiveLimit()
        );

        if (entries.isEmpty()) {
            return List.of();
        }

        List<UUID> entryIds = entries.stream().map(Entry::getId).toList();
        Map<UUID, List<UUID>> symbolIdsByEntry = groupEntryLinks(
                entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, entryIds)
        );
        Map<UUID, List<UUID>> emotionIdsByEntry = groupEntryLinks(
                entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, entryIds)
        );
        Map<UUID, List<UUID>> tagIdsByEntry = groupEntryLinks(
                entryRepository.findTagLinksByUserIdAndEntryIds(userId, entryIds)
        );

        Set<UUID> allSymbolIds = flattenLinkIds(symbolIdsByEntry);
        Set<UUID> allEmotionIds = flattenLinkIds(emotionIdsByEntry);
        Set<UUID> allTagIds = flattenLinkIds(tagIdsByEntry);

        Map<UUID, Symbol> symbolsById = allSymbolIds.isEmpty()
                ? Map.of()
                : symbolRepository.findAllByUserIdAndIdIn(userId, allSymbolIds)
                        .stream()
                        .collect(Collectors.toMap(Symbol::getId, Function.identity()));
        Map<UUID, Emotion> emotionsById = allEmotionIds.isEmpty()
                ? Map.of()
                : emotionRepository.findAllByUserIdAndIdIn(userId, allEmotionIds)
                        .stream()
                        .collect(Collectors.toMap(Emotion::getId, Function.identity()));
        Map<UUID, Tag> tagsById = allTagIds.isEmpty()
                ? Map.of()
                : tagRepository.findAllByUserIdAndIdIn(userId, allTagIds)
                        .stream()
                        .collect(Collectors.toMap(Tag::getId, Function.identity()));

        return entries.stream()
                .map(entry -> {
                    List<String> symbolNames = resolveLinkedItems(
                            symbolIdsByEntry.get(entry.getId()),
                            symbolsById,
                            Symbol::getName
                    ).stream().map(Symbol::getName).toList();

                    List<ConstellationEntryItemResponse.EntryEmotionBadge> emotions = resolveLinkedItems(
                            emotionIdsByEntry.get(entry.getId()),
                            emotionsById,
                            Emotion::getName
                    ).stream()
                            .map(emotion -> ConstellationEntryItemResponse.EntryEmotionBadge.builder()
                                    .id(emotion.getId())
                                    .name(emotion.getName())
                                    .colorHex(emotion.getColorHex())
                                    .quadrant(emotion.getQuadrant())
                                    .glyph(emotion.getGlyph())
                                    .build())
                            .toList();

                    List<String> tagNames = resolveLinkedItems(
                            tagIdsByEntry.get(entry.getId()),
                            tagsById,
                            Tag::getName
                    ).stream().map(Tag::getName).toList();

                    return ConstellationEntryItemResponse.builder()
                            .id(entry.getId())
                            .title(entry.getTitle())
                            .occurredAt(entry.getOccurredAt())
                            .entryType(entry.getEntryType())
                            .entryStatus(entry.getEntryStatus())
                            .excerpt(buildExcerpt(entry.getRawNarrative()))
                            .symbols(symbolNames)
                            .emotions(emotions)
                            .tags(tagNames)
                            .build();
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public DreamClimateResponse getDreamClimate(UUID userId, DreamClimateFilter filter) {
        DreamClimateFilter effectiveFilter = filter != null ? filter : DreamClimateFilter.empty();
        YearMonth yearMonth = effectiveFilter.resolveYearMonth();
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();
        boolean includeDrafts = effectiveFilter.effectiveIncludeDrafts();

        ClimateOverviewProjection overview = retentionAnalyticsRepository.findMonthlyOverview(
                userId,
                startDate,
                endDate,
                includeDrafts
        );
        List<ClimateDayProjection> dailyActivity = retentionAnalyticsRepository.findDailyClimateActivity(
                userId,
                startDate,
                endDate,
                includeDrafts
        );
        List<ClimateDayEmotionProjection> dailyEmotionRows = retentionAnalyticsRepository.findDailyEmotions(
                userId,
                startDate,
                endDate,
                includeDrafts
        );
        List<QuadrantCountProjection> quadrantRows = retentionAnalyticsRepository.findQuadrantDistribution(
                userId,
                startDate,
                endDate,
                includeDrafts
        );

        Map<LocalDate, List<DreamClimateResponse.ClimateEmotionItem>> emotionsByDay = new HashMap<>();
        for (ClimateDayEmotionProjection row : dailyEmotionRows) {
            emotionsByDay
                    .computeIfAbsent(row.getActivityDate(), ignored -> new ArrayList<>())
                    .add(DreamClimateResponse.ClimateEmotionItem.builder()
                            .id(row.getEmotionId())
                            .name(row.getName())
                            .colorHex(row.getColorHex())
                            .glyph(row.getGlyph())
                            .quadrant(parseQuadrant(row.getQuadrant()))
                            .occurrenceCount(row.getOccurrenceCount())
                            .build());
        }

        List<DreamClimateResponse.ClimateDayItem> days = dailyActivity.stream()
                .map(day -> {
                    Map<EmotionQuadrant, Long> quadrantCounts = new EnumMap<>(EmotionQuadrant.class);
                    quadrantCounts.put(EmotionQuadrant.HIGH_ENERGY_POSITIVE, day.getHighEnergyPositiveCount());
                    quadrantCounts.put(EmotionQuadrant.HIGH_ENERGY_NEGATIVE, day.getHighEnergyNegativeCount());
                    quadrantCounts.put(EmotionQuadrant.LOW_ENERGY_NEGATIVE, day.getLowEnergyNegativeCount());
                    quadrantCounts.put(EmotionQuadrant.LOW_ENERGY_POSITIVE, day.getLowEnergyPositiveCount());

                    DreamClimateResponse.ClimateEmotionItem dominantEmotion = day.getDominantEmotionId() != null
                            ? DreamClimateResponse.ClimateEmotionItem.builder()
                                    .id(day.getDominantEmotionId())
                                    .name(day.getDominantEmotionName())
                                    .colorHex(day.getDominantEmotionColorHex())
                                    .glyph(day.getDominantEmotionGlyph())
                                    .quadrant(parseQuadrant(day.getDominantEmotionQuadrant()))
                                    .occurrenceCount(day.getDominantEmotionCount() != null
                                            ? day.getDominantEmotionCount()
                                            : 0L)
                                    .build()
                            : null;

                    return DreamClimateResponse.ClimateDayItem.builder()
                            .date(day.getActivityDate())
                            .entryCount(day.getEntryCount())
                            .hasRecallLog(day.getHasRecallLog())
                            .dominantQuadrant(parseQuadrant(day.getDominantQuadrant()))
                            .dominantEmotion(dominantEmotion)
                            .quadrantCounts(quadrantCounts)
                            .emotions(emotionsByDay.getOrDefault(day.getActivityDate(), List.of()))
                            .build();
                })
                .toList();

        QuadrantBreakdown quadrantBreakdown = buildQuadrantBreakdown(quadrantRows);

        return DreamClimateResponse.builder()
                .month(yearMonth.toString())
                .startDate(startDate)
                .endDate(endDate)
                .totalEntries(overview != null ? overview.getTotalEntries() : 0L)
                .totalDreamEntries(overview != null ? overview.getTotalDreamEntries() : 0L)
                .totalReflectionEntries(overview != null ? overview.getTotalReflectionEntries() : 0L)
                .totalRecallLogs(overview != null ? overview.getTotalRecallLogs() : 0L)
                .activeDays(overview != null ? overview.getActiveDays() : 0L)
                .days(days)
                .quadrantDistribution(quadrantBreakdown.items())
                .unassignedEmotionCount(quadrantBreakdown.unassignedCount())
                .build();
    }

    @Transactional(readOnly = true)
    public WeeklySummaryResponse getWeeklySummary(UUID userId, WeeklySummaryFilter filter) {
        WeeklySummaryFilter effectiveFilter = filter != null ? filter : WeeklySummaryFilter.empty();
        LocalDate startDate = effectiveFilter.resolveStartDate();
        LocalDate endDate = startDate.plusDays(6);
        LocalDate previousStartDate = startDate.minusDays(7);
        LocalDate previousEndDate = startDate.minusDays(1);
        boolean includeDrafts = effectiveFilter.effectiveIncludeDrafts();

        WeeklyOverviewProjection overview = retentionAnalyticsRepository.findWeeklyOverview(
                userId,
                startDate,
                endDate,
                previousStartDate,
                previousEndDate,
                includeDrafts
        );

        long totalEntries = overview != null ? overview.getTotalEntries() : 0L;
        long previousWeekTotalEntries = overview != null ? overview.getPreviousWeekTotalEntries() : 0L;
        Double rawClarity = overview != null ? overview.getAverageClarity() : null;
        Double roundedClarity = rawClarity != null ? Math.round(rawClarity * 10.0) / 10.0 : null;

        List<WeeklySummaryResponse.WeeklySymbolItem> topSymbols = retentionAnalyticsRepository
                .findWeeklyTopSymbols(userId, startDate, endDate, includeDrafts, WEEKLY_RANKING_LIMIT)
                .stream()
                .map(row -> WeeklySummaryResponse.WeeklySymbolItem.builder()
                        .id(row.getId())
                        .name(row.getName())
                        .categoryName(row.getCategoryName())
                        .occurrenceCount(row.getOccurrenceCount())
                        .build())
                .toList();

        List<WeeklySummaryResponse.WeeklyEmotionItem> topEmotions = retentionAnalyticsRepository
                .findWeeklyTopEmotions(userId, startDate, endDate, includeDrafts, WEEKLY_RANKING_LIMIT)
                .stream()
                .map(row -> WeeklySummaryResponse.WeeklyEmotionItem.builder()
                        .id(row.getId())
                        .name(row.getName())
                        .colorHex(row.getColorHex())
                        .glyph(row.getGlyph())
                        .quadrant(parseQuadrant(row.getQuadrant()))
                        .occurrenceCount(row.getOccurrenceCount())
                        .build())
                .toList();

        List<WeeklySummaryResponse.WeeklyTagItem> topTags = retentionAnalyticsRepository
                .findWeeklyTopTags(userId, startDate, endDate, includeDrafts, WEEKLY_RANKING_LIMIT)
                .stream()
                .map(row -> WeeklySummaryResponse.WeeklyTagItem.builder()
                        .id(row.getId())
                        .name(row.getName())
                        .occurrenceCount(row.getOccurrenceCount())
                        .build())
                .toList();

        QuadrantBreakdown quadrantBreakdown = buildQuadrantBreakdown(
                retentionAnalyticsRepository.findQuadrantDistribution(userId, startDate, endDate, includeDrafts)
        );

        List<WeeklySummaryResponse.WeeklyRecurrenceItem> recurrences = retentionAnalyticsRepository
                .findWeeklyRecurrences(
                        userId,
                        startDate,
                        endDate,
                        includeDrafts,
                        WEEKLY_RECURRENCE_MIN_OCCURRENCES,
                        WEEKLY_RECURRENCE_LIMIT
                )
                .stream()
                .map(row -> WeeklySummaryResponse.WeeklyRecurrenceItem.builder()
                        .itemType(row.getItemType())
                        .referenceId(row.getReferenceId())
                        .name(row.getName())
                        .categoryName(row.getCategoryName())
                        .colorHex(row.getColorHex())
                        .glyph(row.getGlyph())
                        .quadrant(parseQuadrant(row.getQuadrant()))
                        .occurrenceCount(row.getOccurrenceCount())
                        .build())
                .toList();

        return WeeklySummaryResponse.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalEntries(totalEntries)
                .dreamCount(overview != null ? overview.getDreamCount() : 0L)
                .reflectionCount(overview != null ? overview.getReflectionCount() : 0L)
                .draftCount(overview != null ? overview.getDraftCount() : 0L)
                .recallLogCount(overview != null ? overview.getRecallLogCount() : 0L)
                .activeDaysCount(overview != null ? overview.getActiveDaysCount() : 0L)
                .averageClarity(roundedClarity)
                .previousWeekTotalEntries(previousWeekTotalEntries)
                .entriesDelta(totalEntries - previousWeekTotalEntries)
                .previousWeekActiveDays(overview != null ? overview.getPreviousWeekActiveDays() : 0L)
                .previousWeekRecallLogs(overview != null ? overview.getPreviousWeekRecallLogs() : 0L)
                .topSymbols(topSymbols)
                .topEmotions(topEmotions)
                .topTags(topTags)
                .quadrants(quadrantBreakdown.items())
                .unassignedEmotionCount(quadrantBreakdown.unassignedCount())
                .recurrences(recurrences)
                .build();
    }

    private QuadrantBreakdown buildQuadrantBreakdown(List<QuadrantCountProjection> rows) {
        Map<EmotionQuadrant, Long> countsByQuadrant = new EnumMap<>(EmotionQuadrant.class);
        for (EmotionQuadrant quadrant : EmotionQuadrant.values()) {
            countsByQuadrant.put(quadrant, 0L);
        }

        long unassignedCount = 0L;
        long totalAssigned = 0L;

        for (QuadrantCountProjection row : rows) {
            EmotionQuadrant quadrant = parseQuadrant(row.getQuadrant());
            if (quadrant == null) {
                unassignedCount += row.getOccurrenceCount();
                continue;
            }
            countsByQuadrant.put(quadrant, countsByQuadrant.get(quadrant) + row.getOccurrenceCount());
            totalAssigned += row.getOccurrenceCount();
        }

        long denominator = totalAssigned;
        List<QuadrantDistributionItem> items = new ArrayList<>();
        for (EmotionQuadrant quadrant : EmotionQuadrant.values()) {
            long count = countsByQuadrant.get(quadrant);
            items.add(QuadrantDistributionItem.builder()
                    .quadrant(quadrant)
                    .occurrenceCount(count)
                    .percentage(calculatePercentage(count, denominator))
                    .build());
        }

        return new QuadrantBreakdown(items, unassignedCount);
    }

    private EmotionQuadrant parseQuadrant(String value) {
        if (value == null || value.isBlank() || "UNASSIGNED".equalsIgnoreCase(value)) {
            return null;
        }
        try {
            return EmotionQuadrant.valueOf(value);
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private record QuadrantBreakdown(List<QuadrantDistributionItem> items, long unassignedCount) {
    }

    private ConstellationGraphResponse.ConstellationNodeItem mapNodeProjection(
            ConstellationNodeProjection projection,
            int degree,
            long connectionWeight
    ) {
        GraphNodeType type = GraphNodeType.valueOf(projection.getNodeType());
        return ConstellationGraphResponse.ConstellationNodeItem.builder()
                .id(projection.getReferenceId())
                .referenceId(projection.getReferenceId())
                .key(buildNodeKey(type, projection.getReferenceId()))
                .type(type)
                .nodeType(type)
                .label(projection.getLabel())
                .occurrenceCount(projection.getOccurrenceCount())
                .degree(degree)
                .connectionWeight(connectionWeight)
                .categoryName(projection.getCategoryName())
                .colorHex(projection.getColorHex())
                .quadrant(parseQuadrant(projection.getQuadrant()))
                .glyph(projection.getGlyph())
                .build();
    }

    private ConstellationGraphResponse.ConstellationNodeItem mapNeighborProjection(
            ConstellationNeighborProjection projection
    ) {
        GraphNodeType type = GraphNodeType.valueOf(projection.getNodeType());
        return ConstellationGraphResponse.ConstellationNodeItem.builder()
                .id(projection.getReferenceId())
                .referenceId(projection.getReferenceId())
                .key(buildNodeKey(type, projection.getReferenceId()))
                .type(type)
                .nodeType(type)
                .label(projection.getLabel())
                .occurrenceCount(projection.getOccurrenceCount())
                .degree(projection.getDegree())
                .connectionWeight(projection.getConnectionWeight())
                .categoryName(projection.getCategoryName())
                .colorHex(projection.getColorHex())
                .quadrant(parseQuadrant(projection.getQuadrant()))
                .glyph(projection.getGlyph())
                .build();
    }

    private ConstellationGraphResponse.ConstellationEdgeItem mapEdgeProjection(
            ConstellationEdgeProjection projection
    ) {
        GraphNodeType sourceType = GraphNodeType.valueOf(projection.getSourceType());
        GraphNodeType targetType = GraphNodeType.valueOf(projection.getTargetType());
        return ConstellationGraphResponse.ConstellationEdgeItem.builder()
                .sourceKey(buildNodeKey(sourceType, projection.getSourceNodeId()))
                .targetKey(buildNodeKey(targetType, projection.getTargetNodeId()))
                .sourceNodeId(projection.getSourceNodeId())
                .targetNodeId(projection.getTargetNodeId())
                .sourceType(sourceType)
                .targetType(targetType)
                .weight(projection.getSharedEntriesCount())
                .sharedEntriesCount(projection.getSharedEntriesCount())
                .degree(projection.getDegree())
                .build();
    }

    private String buildNodeKey(GraphNodeType type, UUID id) {
        return type.name() + ":" + id;
    }

    private Map<UUID, List<UUID>> groupEntryLinks(List<EntryLinkProjection> links) {
        Map<UUID, List<UUID>> grouped = new HashMap<>();
        for (EntryLinkProjection link : links) {
            grouped.computeIfAbsent(link.getEntryId(), ignored -> new ArrayList<>()).add(link.getTargetId());
        }
        return grouped;
    }

    private Set<UUID> flattenLinkIds(Map<UUID, List<UUID>> idsByEntry) {
        Set<UUID> all = new LinkedHashSet<>();
        for (List<UUID> ids : idsByEntry.values()) {
            all.addAll(ids);
        }
        return all;
    }

    private <T> List<T> resolveLinkedItems(
            List<UUID> ids,
            Map<UUID, T> itemsById,
            Function<T, String> nameExtractor
    ) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return ids.stream()
                .map(itemsById::get)
                .filter(Objects::nonNull)
                .sorted(Comparator.comparing(nameExtractor, NAME_COMPARATOR))
                .toList();
    }

    private String buildExcerpt(String rawNarrative) {
        if (rawNarrative == null || rawNarrative.isBlank()) {
            return "";
        }
        String collapsed = rawNarrative.trim().replaceAll("\\s+", " ");
        if (collapsed.length() <= ENTRY_EXCERPT_MAX_LENGTH) {
            return collapsed;
        }
        return collapsed.substring(0, ENTRY_EXCERPT_MAX_LENGTH - 1).trim() + "…";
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
