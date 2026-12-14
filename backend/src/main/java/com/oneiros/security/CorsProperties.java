package com.oneiros.security;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "oneiros.cors")
public record CorsProperties(
        List<String> allowedOrigins
) {
}
