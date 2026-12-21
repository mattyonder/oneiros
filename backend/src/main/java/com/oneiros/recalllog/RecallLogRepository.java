package com.oneiros.recalllog;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RecallLogRepository extends JpaRepository<RecallLog, UUID> {

    @Query(
            value = """
                    SELECT * FROM recall_logs
                    WHERE user_id = :userId
                    ORDER BY logged_date DESC, created_at DESC
                    """,
            nativeQuery = true
    )
    List<RecallLog> findAllByUserId(@Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT rl.*
                    FROM recall_logs rl
                    WHERE rl.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR rl.logged_date >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR rl.logged_date <= CAST(:#{#filter.endDate()} AS DATE))
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM recall_logs rl
                    WHERE rl.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR rl.logged_date >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR rl.logged_date <= CAST(:#{#filter.endDate()} AS DATE))
                    """,
            nativeQuery = true
    )
    Page<RecallLog> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") RecallLogFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM recall_logs
                        WHERE user_id = :userId AND logged_date = :loggedDate
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndLoggedDate(
            @Param("userId") UUID userId,
            @Param("loggedDate") LocalDate loggedDate
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM recall_logs
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);
}
