package com.hyu.coursescheduler.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record BasketReorderRequest(
        @NotNull List<List<UUID>> groups  // 각 리스트 = 같은 우선순위 그룹, 앞 그룹 = 높은 우선순위
) {}
