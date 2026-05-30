package com.hyu.coursescheduler.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record BasketAddRequest(
        @NotNull UUID courseId
) {}
