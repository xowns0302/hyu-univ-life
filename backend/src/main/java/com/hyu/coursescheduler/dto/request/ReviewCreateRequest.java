package com.hyu.coursescheduler.dto.request;

import com.hyu.coursescheduler.entity.Review;
import jakarta.validation.constraints.*;

import java.util.UUID;

public record ReviewCreateRequest(
        @NotNull UUID courseId,

        String reviewText,

        @NotNull @Min(1) @Max(5)
        Integer satisfaction,

        @NotNull
        Review.ExpectedGrade expectedGrade,

        @NotNull
        Review.AttendancePattern attendancePattern,

        @NotNull
        Review.Workload workload,

        @NotNull @Min(1) @Max(5)
        Integer difficulty,

        @NotNull @Min(1) @Max(5)
        Integer achievement,

        @NotNull @Min(1) @Max(5)
        Integer teachingQuality,

        @NotNull
        Review.AssignmentAmount assignmentAmount,

        @NotNull
        Boolean recommended
) {}
