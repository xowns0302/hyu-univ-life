package com.hyu.coursescheduler.dto.response;

import com.hyu.coursescheduler.entity.BasketItem;

import java.util.UUID;

public record BasketItemResponse(
        UUID id,
        CourseResponse course,
        Integer priorityOrder
) {
    public static BasketItemResponse from(BasketItem item, Double avgSatisfaction, Long reviewCount) {
        return new BasketItemResponse(
                item.getId(),
                CourseResponse.from(item.getCourse(), avgSatisfaction, reviewCount),
                item.getPriorityOrder()
        );
    }
}
