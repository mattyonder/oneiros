package com.oneiros.analytics;

import com.oneiros.security.AuthenticatedController;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController extends AuthenticatedController {

    private final AnalyticsService analyticsService;

    @GetMapping("/summary")
    public ResponseEntity<AnalyticsSummaryResponse> getSummary(@ModelAttribute AnalyticsFilter filter) {
        return ResponseEntity.ok(analyticsService.getSummary(currentUserId(), filter));
    }

    @GetMapping("/graph")
    public ResponseEntity<ConstellationGraphResponse> getGraph(@ModelAttribute ConstellationGraphFilter filter) {
        return ResponseEntity.ok(analyticsService.getConstellation(currentUserId(), filter));
    }

    @GetMapping("/graph/entries")
    public ResponseEntity<List<ConstellationEntryItemResponse>> getGraphEntries(
            @ModelAttribute ConstellationEntriesFilter filter
    ) {
        return ResponseEntity.ok(analyticsService.getGraphEntries(currentUserId(), filter));
    }

    @GetMapping("/climate")
    public ResponseEntity<DreamClimateResponse> getDreamClimate(@ModelAttribute DreamClimateFilter filter) {
        return ResponseEntity.ok(analyticsService.getDreamClimate(currentUserId(), filter));
    }

    @GetMapping("/weekly-summary")
    public ResponseEntity<WeeklySummaryResponse> getWeeklySummary(@ModelAttribute WeeklySummaryFilter filter) {
        return ResponseEntity.ok(analyticsService.getWeeklySummary(currentUserId(), filter));
    }
}
