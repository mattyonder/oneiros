package com.oneiros.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "oneiros.security.refresh-token")
public record RefreshTokenProperties(
        long expirationSeconds,
        String cookieName,
        String cookiePath,
        boolean cookieSecure,
        String cookieSameSite
) {
}
