package com.oneiros.emotion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "emotions")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Emotion {

    public static final String DEFAULT_COLOR_HEX = "#64748B";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "name", nullable = false, length = 80)
    private String name;

    @Builder.Default
    @Column(name = "color_hex", nullable = false, length = 7)
    private String colorHex = DEFAULT_COLOR_HEX;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "quadrant", columnDefinition = "emotion_quadrant")
    private EmotionQuadrant quadrant;

    @Column(name = "glyph", length = 40)
    private String glyph;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    void onPrePersist() {
        if (this.colorHex == null || this.colorHex.isBlank()) {
            this.colorHex = DEFAULT_COLOR_HEX;
        }
        this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public void updateDetails(String name, String colorHex, EmotionQuadrant quadrant, String glyph) {
        this.name = name;
        this.colorHex = colorHex;
        this.quadrant = quadrant;
        this.glyph = glyph;
    }
}
