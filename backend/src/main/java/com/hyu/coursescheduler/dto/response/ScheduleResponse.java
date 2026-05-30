package com.hyu.coursescheduler.dto.response;

import com.hyu.coursescheduler.entity.CourseSchedule;

public record ScheduleResponse(
        String day,
        String startTime,
        String endTime
) {
    public static ScheduleResponse from(CourseSchedule s) {
        return new ScheduleResponse(s.getDay().name(), s.getStartTime(), s.getEndTime());
    }
}
