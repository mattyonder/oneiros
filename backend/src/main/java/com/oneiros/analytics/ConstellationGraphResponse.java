package com.oneiros.analytics;

import com.oneiros.emotion.EmotionQuadrant;
import java.util.List;
import java.util.UUID;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ConstellationGraphResponse {

    ConstellationNodeItem center;
    int depth;
    int minFrequency;
    int limit;
    List<ConstellationNodeItem> availableNodes;
    List<ConstellationNodeItem> nodes;
    List<ConstellationEdgeItem> edges;

    @Value
    @Builder
    public static class ConstellationNodeItem {

        UUID id;
        UUID referenceId;
        String key;
        GraphNodeType type;
        GraphNodeType nodeType;
        String label;
        long occurrenceCount;
        int degree;
        long connectionWeight;
        String categoryName;
        String colorHex;
        EmotionQuadrant quadrant;
        String glyph;
    }

    @Value
    @Builder
    public static class ConstellationEdgeItem {

        String sourceKey;
        String targetKey;
        UUID sourceNodeId;
        UUID targetNodeId;
        GraphNodeType sourceType;
        GraphNodeType targetType;
        long weight;
        long sharedEntriesCount;
        int degree;
    }
}
