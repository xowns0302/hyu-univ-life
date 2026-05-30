package com.hyu.coursescheduler.controller;

import com.hyu.coursescheduler.dto.response.CourseDetailResponse;
import com.hyu.coursescheduler.dto.response.CourseResponse;
import com.hyu.coursescheduler.dto.response.PageResponse;
import com.hyu.coursescheduler.service.CourseService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    @GetMapping
    public PageResponse<CourseResponse> getCourses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String college,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer credits,
            @RequestParam(required = false) String courseType,
            @RequestParam(required = false) String grade,
            @RequestParam(required = false) String teachingMethod,
            @RequestParam(required = false) String semester,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return courseService.getCourses(search, college, department, credits, courseType, grade, teachingMethod, semester,
                PageRequest.of(page, size, Sort.by("name")));
    }

    @GetMapping("/filters")
    public Object getFilterOptions() {
        return courseService.getFilterOptions();
    }

    @GetMapping("/{id}")
    public CourseDetailResponse getCourseDetail(@PathVariable UUID id) {
        return courseService.getCourseDetail(id);
    }
}
