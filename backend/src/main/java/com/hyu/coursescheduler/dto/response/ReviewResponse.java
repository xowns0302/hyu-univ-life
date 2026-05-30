package com.hyu.coursescheduler.dto.response;

import com.hyu.coursescheduler.entity.Review;

import java.time.LocalDateTime;
import java.util.UUID;

public record ReviewResponse(
        UUID id,
        String username,
        UUID courseId,
        String reviewText,
        Integer satisfaction,
        String expectedGrade,
        String attendancePattern,
        String workload,
        Integer difficulty,
        Integer achievement,
        Integer teachingQuality,
        String assignmentAmount,
        Boolean recommended,
        LocalDateTime createdAt
) {
    public static ReviewResponse from(Review r) {
        return new ReviewResponse(
                r.getId(),
                r.getUser().getUsername(),
                r.getCourse().getId(),
                r.getReviewText(),
                r.getSatisfaction(),
                r.getExpectedGrade() != null ? r.getExpectedGrade().name() : null,
                r.getAttendancePattern() != null ? r.getAttendancePattern().name() : null,
                r.getWorkload() != null ? r.getWorkload().name() : null,
                r.getDifficulty(),
                r.getAchievement(),
                r.getTeachingQuality(),
                r.getAssignmentAmount() != null ? r.getAssignmentAmount().name() : null,
                r.getRecommended(),
                r.getCreatedAt()
        );
    }
}
