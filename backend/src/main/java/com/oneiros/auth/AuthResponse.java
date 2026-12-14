package com.oneiros.auth;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresIn,
        AuthUserResponse user
) {
}
