package com.oneiros.analytics;

import java.util.List;

public record CooccurrenceGraphResponse(
        List<GraphNodeResponse> nodes,
        List<GraphEdgeResponse> edges
) {
}
