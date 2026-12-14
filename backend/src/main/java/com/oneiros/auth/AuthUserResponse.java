package com.oneiros.auth;

import com.oneiros.user.User;
import java.util.UUID;

public record AuthUserResponse(
        UUID id,
        String name,
        String email,
        String preferredLanguage
) {

    public static AuthUserResponse from(User user) {
        return new AuthUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPreferredLanguage()
        );
    }
}
