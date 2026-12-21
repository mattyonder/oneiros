package com.oneiros.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.exception.ConstellationNodeNotFoundException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.emotion.EmotionRepository;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryLinkProjection;
import com.oneiros.entry.EntryRepository;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbol.SymbolRepository;
import com.oneiros.tag.Tag;
import com.oneiros.tag.TagRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ConstellationServiceTest {

    @Mock
    private AnalyticsRepository analyticsRepository;

    @Mock
    private RetentionAnalyticsRepository retentionAnalyticsRepository;

    @Mock
    private ConstellationRepository constellationRepository;

    @Mock
    private EntryRepository entryRepository;

    @Mock
    private SymbolRepository symbolRepository;

    @Mock
    private EmotionRepository emotionRepository;

    @Mock
    private TagRepository tagRepository;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void getConstellationShouldReturnCenteredEgoNetworkForDepth1AndDepth2AcrossSymbolEmotionAndTag() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        ConstellationNodeProjection centerProjection = nodeProjection(
                symbolId, "SYMBOL", "Escada", 4, "Arquitetura", null, null, null
        );
        ConstellationNeighborProjection degree1Emotion = neighborProjection(
                emotionId, "EMOTION", "Serenidade", 3, null, "#67C9B1", "LOW_ENERGY_POSITIVE", "circle", 1, 3
        );
        ConstellationNeighborProjection degree2Tag = neighborProjection(
                tagId, "TAG", "Noturno", 2, null, null, null, null, 2, 2
        );

        when(constellationRepository.findAvailableNodes(userId, null, null, false, AnalyticsService.CONSTELLATION_CATALOG_LIMIT))
                .thenReturn(List.of(centerProjection));
        when(constellationRepository.findNodeDetails(userId, "SYMBOL", symbolId, null, null, false))
                .thenReturn(Optional.of(centerProjection));
        when(constellationRepository.findEgoNeighbors(userId, "SYMBOL", symbolId, 2, 1, null, null, false, 24))
                .thenReturn(List.of(degree1Emotion, degree2Tag));
        when(constellationRepository.findEgoEdges(
                eq(userId), eq("SYMBOL"), eq(symbolId), eq(1), eq(null), eq(null), eq(false), anyCollection()
        )).thenReturn(List.of(
                edgeProjection(symbolId, "SYMBOL", emotionId, "EMOTION", 3, 1),
                edgeProjection(emotionId, "EMOTION", tagId, "TAG", 2, 2)
        ));

        ConstellationGraphResponse response = analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(GraphNodeType.SYMBOL, symbolId, 2, 1, false, null, null, null)
        );

        assertThat(response.getCenter().getReferenceId()).isEqualTo(symbolId);
        assertThat(response.getCenter().getDegree()).isZero();
        assertThat(response.getDepth()).isEqualTo(2);
        assertThat(response.getNodes()).hasSize(3);
        assertThat(response.getNodes().get(1).getDegree()).isEqualTo(1);
        assertThat(response.getNodes().get(1).getGlyph()).isEqualTo("circle");
        assertThat(response.getNodes().get(1).getQuadrant()).isEqualTo(EmotionQuadrant.LOW_ENERGY_POSITIVE);
        assertThat(response.getNodes().get(2).getDegree()).isEqualTo(2);
        assertThat(response.getEdges()).hasSize(2);
        assertThat(response.getEdges().getFirst().getWeight()).isEqualTo(3);
        assertThat(response.getEdges().getFirst().getDegree()).isEqualTo(1);
        assertThat(response.getEdges().get(1).getDegree()).isEqualTo(2);
    }

    @Test
    void getConstellationShouldKeepCenterNodeVisibleWhenIsolatedByMinFrequency() {
        UUID userId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();

        ConstellationNodeProjection emotionNode = nodeProjection(
                emotionId, "EMOTION", "Curiosidade", 2, null, "#F4A16D", "HIGH_ENERGY_POSITIVE", "sun"
        );

        when(constellationRepository.findAvailableNodes(userId, null, null, true, AnalyticsService.CONSTELLATION_CATALOG_LIMIT))
                .thenReturn(List.of(emotionNode));
        when(constellationRepository.findNodeDetails(userId, "EMOTION", emotionId, null, null, true))
                .thenReturn(Optional.of(emotionNode));
        when(constellationRepository.findEgoNeighbors(userId, "EMOTION", emotionId, 1, 5, null, null, true, 24))
                .thenReturn(List.of());

        ConstellationGraphResponse response = analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(GraphNodeType.EMOTION, emotionId, 1, 5, true, null, null, null)
        );

        assertThat(response.getCenter().getReferenceId()).isEqualTo(emotionId);
        assertThat(response.getNodes()).hasSize(1);
        assertThat(response.getEdges()).isEmpty();
        verify(constellationRepository, never()).findEgoEdges(
                any(), any(), any(), anyInt(), any(), any(), anyBoolean(), anyCollection()
        );
    }

    @Test
    void getConstellationShouldValidateParametersAndThrowNotFoundForForeignNode() {
        UUID userId = UUID.randomUUID();
        UUID foreignId = UUID.randomUUID();

        assertThatThrownBy(() -> analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(GraphNodeType.SYMBOL, null, 1, 1, false, null, null, null)
        )).isInstanceOf(FieldValidationException.class);

        assertThatThrownBy(() -> analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(null, null, 3, 1, false, null, null, null)
        )).isInstanceOf(FieldValidationException.class);

        assertThatThrownBy(() -> analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(null, null, 1, 0, false, null, null, null)
        )).isInstanceOf(FieldValidationException.class);

        assertThatThrownBy(() -> analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(
                        null, null, 1, 1, false, LocalDate.of(2026, 12, 20), LocalDate.of(2026, 12, 1), null
                )
        )).isInstanceOf(FieldValidationException.class);

        when(constellationRepository.findAvailableNodes(userId, null, null, false, AnalyticsService.CONSTELLATION_CATALOG_LIMIT))
                .thenReturn(List.of());
        when(constellationRepository.findNodeDetails(userId, "TAG", foreignId, null, null, false))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> analyticsService.getConstellation(
                userId,
                new ConstellationGraphFilter(GraphNodeType.TAG, foreignId, 1, 1, false, null, null, null)
        )).isInstanceOf(ConstellationNodeNotFoundException.class);
    }

    @Test
    void getGraphEntriesShouldReturnLinkedEntriesForConnectedPairRespectingIncludeDrafts() {
        UUID userId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID entryId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        ConstellationNodeProjection symbolNode = nodeProjection(
                symbolId, "SYMBOL", "Farol", 2, "Arquitetura", null, null, null
        );
        ConstellationNodeProjection emotionNode = nodeProjection(
                emotionId, "EMOTION", "Serenidade", 2, null, "#67C9B1", "LOW_ENERGY_POSITIVE", "circle"
        );
        Entry entry = Entry.builder()
                .id(entryId)
                .userId(userId)
                .title(null)
                .entryType(EntryType.DREAM)
                .entryStatus(EntryStatus.DRAFT)
                .occurredAt(LocalDate.of(2026, 12, 20))
                .rawNarrative("Um farol iluminava o cais silencioso enquanto o mar permanecia calmo.")
                .build();

        when(constellationRepository.findNodeDetails(userId, "SYMBOL", symbolId, null, null, true))
                .thenReturn(Optional.of(symbolNode));
        when(constellationRepository.findNodeDetails(userId, "EMOTION", emotionId, null, null, true))
                .thenReturn(Optional.of(emotionNode));
        when(constellationRepository.findLinkedEntries(
                userId, "SYMBOL", symbolId, "EMOTION", emotionId, null, null, true, 20
        )).thenReturn(List.of(entry));
        when(entryRepository.findSymbolLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, symbolId)));
        when(entryRepository.findEmotionLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, emotionId)));
        when(entryRepository.findTagLinksByUserIdAndEntryIds(userId, List.of(entryId)))
                .thenReturn(List.of(link(entryId, tagId)));
        when(symbolRepository.findAllByUserIdAndIdIn(userId, Set.of(symbolId)))
                .thenReturn(List.of(Symbol.builder().id(symbolId).userId(userId).name("Farol").build()));
        when(emotionRepository.findAllByUserIdAndIdIn(userId, Set.of(emotionId)))
                .thenReturn(List.of(Emotion.builder()
                        .id(emotionId)
                        .userId(userId)
                        .name("Serenidade")
                        .colorHex("#67C9B1")
                        .quadrant(EmotionQuadrant.LOW_ENERGY_POSITIVE)
                        .glyph("circle")
                        .build()));
        when(tagRepository.findAllByUserIdAndIdIn(userId, Set.of(tagId)))
                .thenReturn(List.of(Tag.builder().id(tagId).userId(userId).name("Noturno").build()));

        List<ConstellationEntryItemResponse> entries = analyticsService.getGraphEntries(
                userId,
                new ConstellationEntriesFilter(
                        GraphNodeType.SYMBOL,
                        symbolId,
                        GraphNodeType.EMOTION,
                        emotionId,
                        true,
                        null,
                        null,
                        null
                )
        );

        assertThat(entries).hasSize(1);
        ConstellationEntryItemResponse item = entries.getFirst();
        assertThat(item.getId()).isEqualTo(entryId);
        assertThat(item.getTitle()).isNull();
        assertThat(item.getEntryStatus()).isEqualTo(EntryStatus.DRAFT);
        assertThat(item.getSymbols()).containsExactly("Farol");
        assertThat(item.getEmotions()).hasSize(1);
        assertThat(item.getEmotions().getFirst().getGlyph()).isEqualTo("circle");
        assertThat(item.getTags()).containsExactly("Noturno");
    }

    private ConstellationNodeProjection nodeProjection(
            UUID id,
            String nodeType,
            String label,
            long occurrenceCount,
            String categoryName,
            String colorHex,
            String quadrant,
            String glyph
    ) {
        return new ConstellationNodeProjection() {
            @Override
            public UUID getReferenceId() {
                return id;
            }

            @Override
            public String getNodeType() {
                return nodeType;
            }

            @Override
            public String getLabel() {
                return label;
            }

            @Override
            public long getOccurrenceCount() {
                return occurrenceCount;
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
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public String getGlyph() {
                return glyph;
            }
        };
    }

    private ConstellationNeighborProjection neighborProjection(
            UUID id,
            String nodeType,
            String label,
            long occurrenceCount,
            String categoryName,
            String colorHex,
            String quadrant,
            String glyph,
            int degree,
            long connectionWeight
    ) {
        return new ConstellationNeighborProjection() {
            @Override
            public UUID getReferenceId() {
                return id;
            }

            @Override
            public String getNodeType() {
                return nodeType;
            }

            @Override
            public String getLabel() {
                return label;
            }

            @Override
            public long getOccurrenceCount() {
                return occurrenceCount;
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
            public String getQuadrant() {
                return quadrant;
            }

            @Override
            public String getGlyph() {
                return glyph;
            }

            @Override
            public int getDegree() {
                return degree;
            }

            @Override
            public long getConnectionWeight() {
                return connectionWeight;
            }
        };
    }

    private ConstellationEdgeProjection edgeProjection(
            UUID sourceId,
            String sourceType,
            UUID targetId,
            String targetType,
            long weight,
            int degree
    ) {
        return new ConstellationEdgeProjection() {
            @Override
            public UUID getSourceNodeId() {
                return sourceId;
            }

            @Override
            public String getSourceType() {
                return sourceType;
            }

            @Override
            public UUID getTargetNodeId() {
                return targetId;
            }

            @Override
            public String getTargetType() {
                return targetType;
            }

            @Override
            public long getSharedEntriesCount() {
                return weight;
            }

            @Override
            public int getDegree() {
                return degree;
            }
        };
    }

    private EntryLinkProjection link(UUID entryId, UUID targetId) {
        return new EntryLinkProjection() {
            @Override
            public UUID getEntryId() {
                return entryId;
            }

            @Override
            public UUID getTargetId() {
                return targetId;
            }
        };
    }
}
