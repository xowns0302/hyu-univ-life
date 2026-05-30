package com.hyu.coursescheduler.dto.response;

import java.util.List;

public record TimetableResponse(
        List<ScheduledCourseItem> scheduled,
        List<ExcludedCourseItem> excluded
) {
    public record ScheduledCourseItem(
            Integer priorityOrder,
            CourseResponse course
    ) {}

    public record ExcludedCourseItem(
            Integer priorityOrder,
            CourseResponse course,
            String conflictWith,
            String conflictCourseId  // 시간 충돌 강의의 UUID, 동일 학수번호 충돌 시 null
    ) {}
}
