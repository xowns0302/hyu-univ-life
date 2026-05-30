package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.algorithm.TimetableGenerator;
import com.hyu.coursescheduler.dto.response.CourseResponse;
import com.hyu.coursescheduler.dto.response.TimetableResponse;
import com.hyu.coursescheduler.entity.BasketItem;
import com.hyu.coursescheduler.repository.BasketItemRepository;
import com.hyu.coursescheduler.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TimetableService {

    private final BasketItemRepository basketItemRepository;
    private final ReviewRepository reviewRepository;
    private final TimetableGenerator generator;

    public TimetableResponse generate(UUID userId) {
        List<BasketItem> basket = basketItemRepository.findByUserIdOrderByPriorityOrder(userId);
        TimetableGenerator.Result result = generator.generate(basket);

        List<TimetableResponse.ScheduledCourseItem> scheduled = result.scheduled().stream()
                .map(item -> new TimetableResponse.ScheduledCourseItem(
                        item.getPriorityOrder(),
                        toCourseResponse(item)
                ))
                .toList();

        List<TimetableResponse.ExcludedCourseItem> excluded = result.excluded().stream()
                .map(ei -> new TimetableResponse.ExcludedCourseItem(
                        ei.item().getPriorityOrder(),
                        toCourseResponse(ei.item()),
                        ei.conflictWith(),
                        ei.conflictCourseId() != null ? ei.conflictCourseId().toString() : null
                ))
                .toList();

        return new TimetableResponse(scheduled, excluded);
    }

    private CourseResponse toCourseResponse(BasketItem item) {
        var course = item.getCourse();
        return CourseResponse.from(
                course,
                reviewRepository.avgSatisfactionByCourseId(course.getId()),
                reviewRepository.countByCourseId(course.getId())
        );
    }
}
