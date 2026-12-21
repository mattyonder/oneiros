package com.oneiros.auth;

import com.oneiros.security.AuthenticatedController;
import com.oneiros.security.RefreshTokenProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController extends AuthenticatedController {

    private final AuthService authService;
    private final RefreshTokenProperties refreshTokenProperties;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent
    ) {
        AuthResponse response = authService.register(request, userAgent);
        ResponseCookie cookie = buildRefreshCookie(response.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent
    ) {
        AuthResponse response = authService.login(request, userAgent);
        ResponseCookie cookie = buildRefreshCookie(response.refreshToken());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @Valid @RequestBody(required = false) RefreshTokenRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent,
            HttpServletRequest httpServletRequest
    ) {
        String rawRefreshToken = resolveRefreshToken(httpServletRequest, request);
        String requestDeviceInfo = request != null ? request.deviceInfo() : null;
        AuthResponse response = authService.refresh(rawRefreshToken, requestDeviceInfo, userAgent);
        ResponseCookie cookie = buildRefreshCookie(response.refreshToken());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestBody(required = false) RefreshTokenRequest request,
            HttpServletRequest httpServletRequest
    ) {
        String rawRefreshToken = resolveRefreshToken(httpServletRequest, request);
        authService.logout(rawRefreshToken);
        ResponseCookie clearCookie = buildClearRefreshCookie();
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .build();
    }

    @PostMapping("/logout-all")
    public ResponseEntity<Void> logoutAll() {
        authService.logoutAll(currentUserId());
        ResponseCookie clearCookie = buildClearRefreshCookie();
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .build();
    }

    private String resolveRefreshToken(HttpServletRequest httpServletRequest, RefreshTokenRequest request) {
        String cookieToken = extractCookieValue(httpServletRequest, refreshTokenProperties.cookieName());
        if (cookieToken != null && !cookieToken.isBlank()) {
            return cookieToken;
        }
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            return request.refreshToken();
        }
        return null;
    }

    private String extractCookieValue(HttpServletRequest request, String cookieName) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (cookieName.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private ResponseCookie buildRefreshCookie(String rawRefreshToken) {
        return ResponseCookie.from(refreshTokenProperties.cookieName(), rawRefreshToken)
                .httpOnly(true)
                .secure(refreshTokenProperties.cookieSecure())
                .path(refreshTokenProperties.cookiePath())
                .sameSite(refreshTokenProperties.cookieSameSite())
                .maxAge(Duration.ofSeconds(refreshTokenProperties.expirationSeconds()))
                .build();
    }

    private ResponseCookie buildClearRefreshCookie() {
        return ResponseCookie.from(refreshTokenProperties.cookieName(), "")
                .httpOnly(true)
                .secure(refreshTokenProperties.cookieSecure())
                .path(refreshTokenProperties.cookiePath())
                .sameSite(refreshTokenProperties.cookieSameSite())
                .maxAge(Duration.ZERO)
                .build();
    }
}
