package com.oneiros.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.FieldValidationException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private AnalyticsRepository analyticsRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void deveRetornarResumoComTotaisDistribuicaoRankingsESerieTemporal() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        LocalDate startDate = LocalDate.of(2026, 1, 1);
        LocalDate endDate = LocalDate.of(2026, 12, 31);
        AnalyticsFilter requestFilter = new AnalyticsFilter(startDate, endDate, TimelinePeriod.WEEK);

        when(analyticsRepository.findEntryTotals(userId, requestFilter))
                .thenReturn(totals(10, 7, 3));
        when(analyticsRepository.findTopSymbols(userId, requestFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of(ranking(symbolId, "Oceano", 5, null, "Natureza")));
        when(analyticsRepository.findTopEmotions(userId, requestFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of(ranking(emotionId, "Serenidade", 4, "#38BDF8", null)));
        when(analyticsRepository.findTopTags(userId, requestFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of(ranking(tagId, "Travessia", 3, null, null)));
        when(analyticsRepository.findTimeline(userId, requestFilter))
                .thenReturn(List.of(
                        timelinePoint(LocalDate.of(2026, 12, 7), 4, 3, 1),
                        timelinePoint(LocalDate.of(2026, 12, 14), 6, 4, 2)
                ));

        AnalyticsSummaryResponse response = analyticsService.getSummary(userId, requestFilter);

        assertThat(response.totalEntries()).isEqualTo(10);
        assertThat(response.dreamCount()).isEqualTo(7);
        assertThat(response.reflectionCount()).isEqualTo(3);
        assertThat(response.dreamPercentage()).isEqualTo(70.0);
        assertThat(response.reflectionPercentage()).isEqualTo(30.0);
        assertThat(response.timelinePeriod()).isEqualTo(TimelinePeriod.WEEK);
        assertThat(response.topSymbols()).hasSize(1);
        assertThat(response.topSymbols().getFirst().name()).isEqualTo("Oceano");
        assertThat(response.topSymbols().getFirst().categoryName()).isEqualTo("Natureza");
        assertThat(response.topEmotions()).hasSize(1);
        assertThat(response.topEmotions().getFirst().colorHex()).isEqualTo("#38BDF8");
        assertThat(response.topTags()).hasSize(1);
        assertThat(response.topTags().getFirst().name()).isEqualTo("Travessia");
        assertThat(response.timeline()).hasSize(2);
        assertThat(response.timeline().getFirst().periodStart()).isEqualTo(LocalDate.of(2026, 12, 7));
    }

    @Test
    void deveRetornarResumoZeradoQuandoUsuarioNaoPossuirEntradas() {
        UUID userId = UUID.randomUUID();
        AnalyticsFilter normalizedFilter = new AnalyticsFilter(null, null, TimelinePeriod.MONTH);

        when(analyticsRepository.findEntryTotals(userId, normalizedFilter)).thenReturn(totals(0, 0, 0));
        when(analyticsRepository.findTopSymbols(userId, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTopEmotions(userId, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTopTags(userId, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTimeline(userId, normalizedFilter)).thenReturn(List.of());

        AnalyticsSummaryResponse response = analyticsService.getSummary(userId, null);

        assertThat(response.totalEntries()).isZero();
        assertThat(response.dreamPercentage()).isZero();
        assertThat(response.reflectionPercentage()).isZero();
        assertThat(response.timelinePeriod()).isEqualTo(TimelinePeriod.MONTH);
        assertThat(response.topSymbols()).isEmpty();
        assertThat(response.topEmotions()).isEmpty();
        assertThat(response.topTags()).isEmpty();
        assertThat(response.timeline()).isEmpty();
    }

    @Test
    void deveRetornarGrafoDeCoocorrenciaComNosEArestasPonderadas() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        AnalyticsFilter filter = new AnalyticsFilter(
                LocalDate.of(2026, 11, 1),
                LocalDate.of(2026, 12, 31),
                null
        );
        AnalyticsFilter normalizedFilter = filter.normalized();

        when(analyticsRepository.findGraphNodes(userId, normalizedFilter)).thenReturn(List.of(
                graphNode(symbolId, "Ponte", "SYMBOL", 4, null, "Lugares"),
                graphNode(emotionId, "Calma", "EMOTION", 3, "#64748B", null),
                graphNode(tagId, "Travessia", "TAG", 2, null, null)
        ));
        when(analyticsRepository.findGraphEdges(userId, normalizedFilter)).thenReturn(List.of(
                graphEdge(symbolId, emotionId, 3),
                graphEdge(symbolId, tagId, 2)
        ));

        CooccurrenceGraphResponse graph = analyticsService.getGraph(userId, filter);

        assertThat(graph.nodes()).hasSize(3);
        assertThat(graph.nodes()).extracting(GraphNodeResponse::nodeType)
                .containsExactly(GraphNodeType.SYMBOL, GraphNodeType.EMOTION, GraphNodeType.TAG);
        assertThat(graph.nodes().getFirst().categoryName()).isEqualTo("Lugares");
        assertThat(graph.nodes().get(1).colorHex()).isEqualTo("#64748B");

        assertThat(graph.edges()).hasSize(2);
        assertThat(graph.edges().getFirst().sourceNodeId()).isEqualTo(symbolId);
        assertThat(graph.edges().getFirst().targetNodeId()).isEqualTo(emotionId);
        assertThat(graph.edges().getFirst().sharedEntriesCount()).isEqualTo(3);
    }

    @Test
    void deveIsolarResumoEGrafoEstritamentePorUserIdEntreContas() {
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        UUID symbolA = UUID.randomUUID();
        AnalyticsFilter normalizedFilter = AnalyticsFilter.empty().normalized();

        when(analyticsRepository.findEntryTotals(userA, normalizedFilter)).thenReturn(totals(3, 2, 1));
        when(analyticsRepository.findTopSymbols(userA, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of(ranking(symbolA, "Espelho", 2, null, "Objetos")));
        when(analyticsRepository.findTopEmotions(userA, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTopTags(userA, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTimeline(userA, normalizedFilter)).thenReturn(List.of());

        when(analyticsRepository.findEntryTotals(userB, normalizedFilter)).thenReturn(totals(0, 0, 0));
        when(analyticsRepository.findTopSymbols(userB, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTopEmotions(userB, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTopTags(userB, normalizedFilter, AnalyticsService.DEFAULT_RANKING_LIMIT))
                .thenReturn(List.of());
        when(analyticsRepository.findTimeline(userB, normalizedFilter)).thenReturn(List.of());

        when(analyticsRepository.findGraphNodes(userA, normalizedFilter))
                .thenReturn(List.of(graphNode(symbolA, "Espelho", "SYMBOL", 2, null, "Objetos")));
        when(analyticsRepository.findGraphEdges(userA, normalizedFilter)).thenReturn(List.of());
        when(analyticsRepository.findGraphNodes(userB, normalizedFilter)).thenReturn(List.of());
        when(analyticsRepository.findGraphEdges(userB, normalizedFilter)).thenReturn(List.of());

        AnalyticsSummaryResponse summaryA = analyticsService.getSummary(userA, AnalyticsFilter.empty());
        AnalyticsSummaryResponse summaryB = analyticsService.getSummary(userB, AnalyticsFilter.empty());
        CooccurrenceGraphResponse graphA = analyticsService.getGraph(userA, AnalyticsFilter.empty());
        CooccurrenceGraphResponse graphB = analyticsService.getGraph(userB, AnalyticsFilter.empty());

        assertThat(summaryA.totalEntries()).isEqualTo(3);
        assertThat(summaryA.dreamPercentage()).isEqualTo(66.67);
        assertThat(summaryA.reflectionPercentage()).isEqualTo(33.33);
        assertThat(summaryB.totalEntries()).isZero();
        assertThat(graphA.nodes()).hasSize(1);
        assertThat(graphB.nodes()).isEmpty();
    }

    @Test
    void deveRejeitarIntervaloDeDatasInvalidoNoResumoENoGrafo() {
        UUID userId = UUID.randomUUID();
        AnalyticsFilter invalidFilter = new AnalyticsFilter(
                LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 1, 1),
                TimelinePeriod.MONTH
        );

        assertThatThrownBy(() -> analyticsService.getSummary(userId, invalidFilter))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("startDate", "entry.error.invalidDateRange");

        assertThatThrownBy(() -> analyticsService.getGraph(userId, invalidFilter))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("startDate", "entry.error.invalidDateRange");

        verify(analyticsRepository, never()).findEntryTotals(any(), any());
        verify(analyticsRepository, never()).findTopSymbols(any(), any(), anyInt());
        verify(analyticsRepository, never()).findGraphNodes(any(), any());
        verify(analyticsRepository, never()).findGraphEdges(any(), any());
    }

    private EntryTotalsProjection totals(long total, long dreams, long reflections) {
        return new EntryTotalsProjection() {
            @Override
            public long getTotalEntries() {
                return total;
            }

            @Override
            public long getDreamCount() {
                return dreams;
            }

            @Override
            public long getReflectionCount() {
                return reflections;
            }
        };
    }

    private RankingItemProjection ranking(
            UUID id,
            String name,
            long count,
            String colorHex,
            String categoryName
    ) {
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
                return colorHex;
            }

            @Override
            public String getCategoryName() {
                return categoryName;
            }
        };
    }

    private TimelinePointProjection timelinePoint(
            LocalDate periodStart,
            long total,
            long dreams,
            long reflections
    ) {
        return new TimelinePointProjection() {
            @Override
            public LocalDate getPeriodStart() {
                return periodStart;
            }

            @Override
            public long getTotalEntries() {
                return total;
            }

            @Override
            public long getDreamCount() {
                return dreams;
            }

            @Override
            public long getReflectionCount() {
                return reflections;
            }
        };
    }

    private GraphNodeProjection graphNode(
            UUID referenceId,
            String label,
            String nodeType,
            long count,
            String colorHex,
            String categoryName
    ) {
        return new GraphNodeProjection() {
            @Override
            public UUID getReferenceId() {
                return referenceId;
            }

            @Override
            public String getLabel() {
                return label;
            }

            @Override
            public String getNodeType() {
                return nodeType;
            }

            @Override
            public long getOccurrenceCount() {
                return count;
            }

            @Override
            public String getColorHex() {
                return colorHex;
            }

            @Override
            public String getCategoryName() {
                return categoryName;
            }
        };
    }

    private GraphEdgeProjection graphEdge(UUID sourceNodeId, UUID targetNodeId, long sharedEntriesCount) {
        return new GraphEdgeProjection() {
            @Override
            public UUID getSourceNodeId() {
                return sourceNodeId;
            }

            @Override
            public UUID getTargetNodeId() {
                return targetNodeId;
            }

            @Override
            public long getSharedEntriesCount() {
                return sharedEntriesCount;
            }
        };
    }
}
