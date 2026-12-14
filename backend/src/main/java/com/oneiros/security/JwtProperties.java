package com.oneiros.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "oneiros.security.jwt")
public record JwtProperties(
        String secret,
        long expirationSeconds
) {
}
