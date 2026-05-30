package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.dto.request.BasketAddRequest;
import com.hyu.coursescheduler.dto.request.BasketReorderRequest;
import com.hyu.coursescheduler.dto.response.BasketItemResponse;
import com.hyu.coursescheduler.entity.BasketItem;
import com.hyu.coursescheduler.exception.BadRequestException;
import com.hyu.coursescheduler.exception.DuplicateException;
import com.hyu.coursescheduler.exception.ResourceNotFoundException;
import com.hyu.coursescheduler.repository.BasketItemRepository;
import com.hyu.coursescheduler.repository.CourseRepository;
import com.hyu.coursescheduler.repository.ReviewRepository;
import com.hyu.coursescheduler.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BasketService {

    private final BasketItemRepository basketItemRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final ReviewRepository reviewRepository;

    @Transactional(readOnly = true)
    public List<BasketItemResponse> getBasket(UUID userId) {
        return basketItemRepository.findByUserIdOrderByPriorityOrder(userId).stream()
                .map(item -> BasketItemResponse.from(
                        item,
                        reviewRepository.avgSatisfactionByCourseId(item.getCourse().getId()),
                        reviewRepository.countByCourseId(item.getCourse().getId())
                ))
                .toList();
    }

    @Transactional
    public BasketItemResponse addToBasket(UUID userId, BasketAddRequest req) {
        var user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));
        var course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("강의를 찾을 수 없습니다."));

        if (basketItemRepository.existsByUserIdAndCourseId(userId, req.courseId())) {
            throw new DuplicateException("이미 수강바구니에 담긴 강의입니다.");
        }

        int nextOrder = basketItemRepository.findMaxPriorityOrderByUserId(userId)
                .map(max -> max + 1).orElse(0);

        BasketItem item = BasketItem.builder()
                .user(user)
                .course(course)
                .priorityOrder(nextOrder)
                .build();

        basketItemRepository.save(item);
        return BasketItemResponse.from(item,
                reviewRepository.avgSatisfactionByCourseId(course.getId()),
                reviewRepository.countByCourseId(course.getId()));
    }

    @Transactional
    public void reorder(UUID userId, BasketReorderRequest req) {
        List<BasketItem> items = basketItemRepository.findByUserIdOrderByPriorityOrder(userId);
        int total = req.groups().stream().mapToInt(List::size).sum();

        if (items.size() != total) {
            throw new BadRequestException("바구니 항목 수가 일치하지 않습니다.");
        }

        for (int groupIdx = 0; groupIdx < req.groups().size(); groupIdx++) {
            final int priority = groupIdx;
            for (UUID courseId : req.groups().get(groupIdx)) {
                items.stream()
                        .filter(item -> item.getCourse().getId().equals(courseId))
                        .findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("바구니에 없는 강의입니다: " + courseId))
                        .setPriorityOrder(priority);
            }
        }
    }

    @Transactional
    public void removeFromBasket(UUID userId, UUID courseId) {
        if (!basketItemRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw new ResourceNotFoundException("바구니에 해당 강의가 없습니다.");
        }
        basketItemRepository.deleteByUserIdAndCourseId(userId, courseId);

        // 그룹 구조를 유지하면서 0부터 재정렬
        List<BasketItem> remaining = basketItemRepository.findByUserIdOrderByPriorityOrder(userId);
        if (!remaining.isEmpty()) {
            int newPriority = 0;
            int prev = remaining.get(0).getPriorityOrder();
            remaining.get(0).setPriorityOrder(0);
            for (int i = 1; i < remaining.size(); i++) {
                if (remaining.get(i).getPriorityOrder() != prev) {
                    prev = remaining.get(i).getPriorityOrder();
                    newPriority++;
                }
                remaining.get(i).setPriorityOrder(newPriority);
            }
        }
    }
}
