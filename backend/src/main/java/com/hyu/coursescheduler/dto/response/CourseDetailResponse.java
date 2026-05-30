package com.hyu.coursescheduler.dto.response;

import com.hyu.coursescheduler.entity.Course;

import java.util.List;
import java.util.UUID;

public record CourseDetailResponse(
        UUID id,
        String code,
        String classNo,
        String name,
        String nameOld,
        String professor,
        String section,
        Integer credits,
        Integer lectureHours,
        Integer labHours,
        String college,
        String department,
        String managingDept,
        String grade,
        String semester,
        String courseType,
        String unit,
        String area,
        String degree,
        String classType,
        String teachingMethod,
        String capacity,
        String classroom,
        String engineeringCert,
        String restriction,
        String competency,
        String description,
        List<ScheduleResponse> schedules,
        ReviewStatsResponse stats
) {
    public static CourseDetailResponse from(Course c, ReviewStatsResponse stats) {
        return new CourseDetailResponse(
                c.getId(), c.getCode(), c.getClassNo(), c.getName(), c.getNameOld(),
                c.getProfessor(), c.getSection(), c.getCredits(),
                c.getLectureHours(), c.getLabHours(),
                c.getCollege(), c.getDepartment(), c.getManagingDept(),
                c.getGrade(), c.getSemester(), c.getCourseType(),
                c.getUnit(), c.getArea(), c.getDegree(), c.getClassType(),
                c.getTeachingMethod(), c.getCapacity(), c.getClassroom(),
                c.getEngineeringCert(), c.getRestriction(), c.getCompetency(),
                c.getDescription(),
                c.getSchedules().stream().map(ScheduleResponse::from).toList(),
                stats
        );
    }
}
