package com.oneiros.analytics;

import com.oneiros.common.exception.FieldValidationException;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;

public record ConstellationEntriesFilter(
        GraphNodeType nodeType,
        UUID nodeId,
        GraphNodeType connectedNodeType,
        UUID connectedNodeId,
        Boolean includeDrafts,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,
        Integer limit
) {

    public static final int DEFAULT_LIMIT = 20;
    public static final int MAX_LIMIT = 100;

    public boolean hasConnectedNode() {
        return connectedNodeType != null && connectedNodeId != null;
    }

    public boolean effectiveIncludeDrafts() {
        return Boolean.TRUE.equals(includeDrafts);
    }

    public int effectiveLimit() {
        return limit != null ? limit : DEFAULT_LIMIT;
    }

    public void validate() {
        if (nodeType == null || nodeId == null) {
            throw new FieldValidationException("nodeId", "analytics.error.nodeRequired");
        }
        if ((connectedNodeType == null) != (connectedNodeId == null)) {
            throw new FieldValidationException("connectedNodeId", "analytics.error.connectedNodePairRequired");
        }
        int resolvedLimit = effectiveLimit();
        if (resolvedLimit < 1 || resolvedLimit > MAX_LIMIT) {
            throw new FieldValidationException("limit", "analytics.error.invalidLimit");
        }
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }
}
