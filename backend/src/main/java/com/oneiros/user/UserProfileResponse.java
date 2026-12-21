package com.oneiros.user;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UserProfileResponse(
        UUID id,
        String name,
        String email,
        String preferredLanguage,
        ThemePreference preferredTheme,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPreferredLanguage(),
                user.getPreferredTheme(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
