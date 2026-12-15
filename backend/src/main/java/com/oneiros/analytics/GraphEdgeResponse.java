package com.oneiros.analytics;

import java.util.UUID;

public record GraphEdgeResponse(
        UUID sourceNodeId,
        UUID targetNodeId,
        long sharedEntriesCount
) {

    public static GraphEdgeResponse from(GraphEdgeProjection projection) {
        return new GraphEdgeResponse(
                projection.getSourceNodeId(),
                projection.getTargetNodeId(),
                projection.getSharedEntriesCount()
        );
    }
}
