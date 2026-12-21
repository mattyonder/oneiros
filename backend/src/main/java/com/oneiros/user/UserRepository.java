package com.oneiros.user;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    @Query(value = "SELECT * FROM users WHERE id = :id", nativeQuery = true)
    Optional<User> findProfileById(@Param("id") UUID id);

    @Query(value = "SELECT * FROM users WHERE LOWER(email) = LOWER(:email)", nativeQuery = true)
    Optional<User> findByEmailIgnoreCase(@Param("email") String email);

    @Query(value = "SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email) = LOWER(:email))", nativeQuery = true)
    boolean existsByEmailIgnoreCase(@Param("email") String email);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE users
                    SET name = :name,
                        password_hash = :passwordHash,
                        preferred_language = :preferredLanguage,
                        preferred_theme = CAST(:preferredTheme AS theme_preference),
                        updated_at = now()
                    WHERE id = :id
                    """,
            nativeQuery = true
    )
    int updateProfileById(
            @Param("id") UUID id,
            @Param("name") String name,
            @Param("passwordHash") String passwordHash,
            @Param("preferredLanguage") String preferredLanguage,
            @Param("preferredTheme") String preferredTheme
    );
}
