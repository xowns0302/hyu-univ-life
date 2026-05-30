package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.dto.request.ReviewCreateRequest;
import com.hyu.coursescheduler.dto.response.PageResponse;
import com.hyu.coursescheduler.dto.response.ReviewResponse;
import com.hyu.coursescheduler.entity.Review;
import com.hyu.coursescheduler.exception.BadRequestException;
import com.hyu.coursescheduler.exception.ResourceNotFoundException;
import com.hyu.coursescheduler.repository.CourseRepository;
import com.hyu.coursescheduler.repository.ReviewRepository;
import com.hyu.coursescheduler.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getReviews(UUID courseId, Pageable pageable) {
        var course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("강의를 찾을 수 없습니다: " + courseId));
        return PageResponse.from(
                reviewRepository.findByCodeAndProfessorOrderByCreatedAtDesc(
                        course.getCode(), course.getProfessor(), pageable)
                        .map(ReviewResponse::from)
        );
    }

    @Transactional
    public ReviewResponse createReview(UUID userId, ReviewCreateRequest req) {
        var user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));
        var course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("강의를 찾을 수 없습니다: " + req.courseId()));

        if (reviewRepository.existsByUserIdAndCodeAndProfessor(userId, course.getCode(), course.getProfessor())) {
            throw new BadRequestException("이미 리뷰를 작성한 강의입니다.");
        }

        Review review = Review.builder()
                .user(user)
                .course(course)
                .reviewText(req.reviewText())
                .satisfaction(req.satisfaction())
                .expectedGrade(req.expectedGrade())
                .attendancePattern(req.attendancePattern())
                .workload(req.workload())
                .difficulty(req.difficulty())
                .achievement(req.achievement())
                .teachingQuality(req.teachingQuality())
                .assignmentAmount(req.assignmentAmount())
                .recommended(req.recommended())
                .build();

        return ReviewResponse.from(reviewRepository.save(review));
    }
}
