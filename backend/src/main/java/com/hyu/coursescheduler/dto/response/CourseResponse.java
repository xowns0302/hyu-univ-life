package com.hyu.coursescheduler.dto.response;

import com.hyu.coursescheduler.entity.Course;

import java.util.List;
import java.util.UUID;

public record CourseResponse(
        UUID id,
        String code,
        String classNo,
        String name,
        String professor,
        String section,
        Integer credits,
        String college,
        String department,
        String grade,
        String semester,
        String courseType,
        String teachingMethod,
        String classroom,
        String capacity,
        String description,
        List<ScheduleResponse> schedules,
        Double avgSatisfaction,
        Integer reviewCount
) {
    public static CourseResponse from(Course c, Double avgSatisfaction, Long reviewCount) {
        return new CourseResponse(
                c.getId(), c.getCode(), c.getClassNo(), c.getName(), c.getProfessor(),
                c.getSection(), c.getCredits(), c.getCollege(), c.getDepartment(),
                c.getGrade(), c.getSemester(), c.getCourseType(), c.getTeachingMethod(),
                c.getClassroom(), c.getCapacity(), c.getDescription(),
                c.getSchedules().stream().map(ScheduleResponse::from).toList(),
                avgSatisfaction,
                reviewCount == null ? 0 : reviewCount.intValue()
        );
    }
}
