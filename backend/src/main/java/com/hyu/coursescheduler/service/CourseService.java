package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.dto.response.*;
import com.hyu.coursescheduler.repository.CourseSpec;
import com.hyu.coursescheduler.entity.Review;
import com.hyu.coursescheduler.exception.ResourceNotFoundException;
import com.hyu.coursescheduler.repository.CourseRepository;
import com.hyu.coursescheduler.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final ReviewRepository reviewRepository;

    public PageResponse<CourseResponse> getCourses(String search, String college, String department,
                                                   Integer credits, String courseType,
                                                   String grade, String teachingMethod,
                                                   String semester, Pageable pageable) {
        Page<CourseResponse> page = courseRepository
                .findAll(CourseSpec.withFilters(search, college, department, credits, courseType, grade, teachingMethod, semester), pageable)
                .map(c -> CourseResponse.from(
                        c,
                        reviewRepository.avgSatisfactionByCodeAndProfessor(c.getCode(), c.getProfessor()),
                        reviewRepository.countByCodeAndProfessor(c.getCode(), c.getProfessor())
                ));
        return PageResponse.from(page);
    }

    public Map<String, Object> getFilterOptions() {
        List<String> colleges = courseRepository.findDistinctColleges();
        Map<String, List<String>> collegeMap = new LinkedHashMap<>();
        for (String college : colleges) {
            collegeMap.put(college, courseRepository.findDepartmentsByCollege(college));
        }
        return Map.of(
                "collegeMap",      collegeMap,
                "courseTypes",     courseRepository.findDistinctCourseTypes(),
                "grades",          courseRepository.findDistinctGrades(),
                "teachingMethods", List.of("대면", "원격"),
                "semesters",       courseRepository.findDistinctSemesters()
        );
    }

    public CourseDetailResponse getCourseDetail(UUID id) {
        var course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("강의를 찾을 수 없습니다: " + id));

        List<Review> reviews = reviewRepository.findByCodeAndProfessor(course.getCode(), course.getProfessor());
        ReviewStatsResponse stats = buildStats(reviews);

        return CourseDetailResponse.from(course, stats);
    }

    private ReviewStatsResponse buildStats(List<Review> reviews) {
        if (reviews.isEmpty()) {
            return new ReviewStatsResponse(0, 0, 0, 0, 0, 0, 0,
                    Map.of(), Map.of(), Map.of(), Map.of());
        }

        double avgSatisfaction   = avg(reviews, r -> r.getSatisfaction().doubleValue());
        double avgDifficulty     = avg(reviews, r -> r.getDifficulty().doubleValue());
        double avgAchievement    = avg(reviews, r -> r.getAchievement().doubleValue());
        double avgTeachingQuality = avg(reviews, r -> r.getTeachingQuality().doubleValue());

        long recommended    = reviews.stream().filter(Review::getRecommended).count();
        long notRecommended = reviews.size() - recommended;

        return new ReviewStatsResponse(
                reviews.size(),
                round(avgSatisfaction),
                round(avgDifficulty),
                round(avgAchievement),
                round(avgTeachingQuality),
                (int) recommended,
                (int) notRecommended,
                dist(reviews, r -> r.getAttendancePattern() != null ? r.getAttendancePattern().name() : "UNKNOWN"),
                dist(reviews, r -> r.getWorkload() != null ? r.getWorkload().name() : "UNKNOWN"),
                dist(reviews, r -> r.getAssignmentAmount() != null ? r.getAssignmentAmount().name() : "UNKNOWN"),
                dist(reviews, r -> r.getExpectedGrade() != null ? r.getExpectedGrade().name() : "UNKNOWN")
        );
    }

    private double avg(List<Review> reviews, java.util.function.Function<Review, Double> extractor) {
        return reviews.stream().mapToDouble(extractor::apply).average().orElse(0);
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private Map<String, Integer> dist(List<Review> reviews,
                                      java.util.function.Function<Review, String> keyExtractor) {
        return reviews.stream().collect(
                Collectors.groupingBy(keyExtractor, Collectors.collectingAndThen(Collectors.counting(), Long::intValue))
        );
    }
}
