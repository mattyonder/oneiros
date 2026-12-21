package com.oneiros.recalllog;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RecallLogResponse(
        UUID id,
        LocalDate loggedDate,
        OffsetDateTime createdAt
) {

    public static RecallLogResponse from(RecallLog recallLog) {
        return new RecallLogResponse(
                recallLog.getId(),
                recallLog.getLoggedDate(),
                recallLog.getCreatedAt()
        );
    }
}
