package com.oneiros.auth;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    @Query(
            value = """
                    SELECT * FROM refresh_tokens
                    WHERE token_hash = :tokenHash
                    """,
            nativeQuery = true
    )
    Optional<RefreshToken> findByTokenHash(@Param("tokenHash") String tokenHash);

    @Query(
            value = """
                    SELECT * FROM refresh_tokens
                    WHERE user_id = :userId
                    ORDER BY created_at DESC
                    """,
            nativeQuery = true
    )
    List<RefreshToken> findAllByUserId(@Param("userId") UUID userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE refresh_tokens
                    SET revoked_at = :revokedAt
                    WHERE id = :id AND revoked_at IS NULL
                    """,
            nativeQuery = true
    )
    int revokeById(@Param("id") UUID id, @Param("revokedAt") OffsetDateTime revokedAt);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE refresh_tokens
                    SET revoked_at = :revokedAt
                    WHERE token_hash = :tokenHash AND revoked_at IS NULL
                    """,
            nativeQuery = true
    )
    int revokeByTokenHash(@Param("tokenHash") String tokenHash, @Param("revokedAt") OffsetDateTime revokedAt);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE refresh_tokens
                    SET revoked_at = :revokedAt
                    WHERE user_id = :userId AND revoked_at IS NULL
                    """,
            nativeQuery = true
    )
    int revokeAllActiveByUserId(@Param("userId") UUID userId, @Param("revokedAt") OffsetDateTime revokedAt);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM refresh_tokens
                    WHERE expires_at < :cutoff
                    """,
            nativeQuery = true
    )
    int deleteExpiredBefore(@Param("cutoff") OffsetDateTime cutoff);
}
