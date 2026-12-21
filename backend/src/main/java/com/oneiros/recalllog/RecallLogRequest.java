package com.oneiros.recalllog;

import java.time.LocalDate;

public record RecallLogRequest(
        LocalDate loggedDate
) {
}
