package com.oneiros.auth;

public record AuthResponse(
        String token,
        String refreshToken,
        String tokenType,
        long expiresIn,
        long refreshExpiresIn,
        AuthUserResponse user
) {
}
