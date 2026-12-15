package com.oneiros.analytics;

import java.util.UUID;

public record GraphNodeResponse(
        UUID referenceId,
        String label,
        GraphNodeType nodeType,
        long occurrenceCount,
        String colorHex,
        String categoryName
) {

    public static GraphNodeResponse from(GraphNodeProjection projection) {
        return new GraphNodeResponse(
                projection.getReferenceId(),
                projection.getLabel(),
                GraphNodeType.valueOf(projection.getNodeType()),
                projection.getOccurrenceCount(),
                projection.getColorHex(),
                projection.getCategoryName()
        );
    }
}
