package com.hyu.coursescheduler.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record WizardGenerateRequest(
        @NotNull List<UUID> mandatoryCourseIds,
        @NotNull List<List<UUID>> groups,   // index 0 = 최고 우선순위 그룹
        @Min(1) @Max(30) int maxResults
) {}
