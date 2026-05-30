package com.hyu.coursescheduler.dto.response;

import java.util.List;

public record WizardGenerateResponse(
        List<WizardTimetable> timetables,
        String error   // null이면 정상
) {
    public record WizardTimetable(
            String id,
            List<CourseResponse> mandatory,
            List<GroupResultItem> groupResults,
            int totalCredits,
            int idleMinutes,
            int groupsIncluded,
            int totalGroups
    ) {}

    public record GroupResultItem(
            int groupIndex,
            CourseResponse selectedCourse,  // null이면 해당 그룹 충돌로 제외
            boolean included
    ) {}
}
