package com.hyu.coursescheduler.dto.response;

import java.util.Map;

public record ReviewStatsResponse(
        int totalReviews,
        double avgSatisfaction,
        double avgDifficulty,
        double avgAchievement,
        double avgTeachingQuality,
        int recommendedCount,
        int notRecommendedCount,
        Map<String, Integer> attendancePatternDist,
        Map<String, Integer> workloadDist,
        Map<String, Integer> assignmentAmountDist,
        Map<String, Integer> expectedGradeDist
) {}
