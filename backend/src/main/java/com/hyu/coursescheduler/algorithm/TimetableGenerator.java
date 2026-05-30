package com.hyu.coursescheduler.algorithm;

import com.hyu.coursescheduler.entity.BasketItem;
import com.hyu.coursescheduler.entity.Course;
import com.hyu.coursescheduler.entity.CourseSchedule;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class TimetableGenerator {

    public record Result(
            List<BasketItem> scheduled,
            List<ExcludedItem> excluded
    ) {}

    public record ExcludedItem(
            BasketItem item,
            String conflictWith,
            UUID conflictCourseId  // 시간 충돌 시 상대 강의 ID (동일 학수번호 충돌 시 null)
    ) {}

    public Result generate(List<BasketItem> basket) {
        List<BasketItem> scheduled = new ArrayList<>();
        List<ExcludedItem> excluded = new ArrayList<>();

        for (BasketItem item : basket) {
            Course course = item.getCourse();

            BasketItem sameCode = hasSameCode(course)
                    ? scheduled.stream()
                            .filter(s -> isSameCode(s.getCourse(), course))
                            .findFirst()
                            .orElse(null)
                    : null;

            if (sameCode != null) {
                excluded.add(new ExcludedItem(item, sameCode.getCourse().getName() + " (동일 학수번호)", null));
                continue;
            }

            BasketItem timeConflict = scheduled.stream()
                    .filter(s -> hasTimeConflict(s.getCourse(), course))
                    .findFirst()
                    .orElse(null);

            if (timeConflict == null) {
                scheduled.add(item);
            } else {
                excluded.add(new ExcludedItem(item, timeConflict.getCourse().getName(), timeConflict.getCourse().getId()));
            }
        }

        return new Result(scheduled, excluded);
    }

    private boolean hasSameCode(Course c) {
        return c.getCode() != null && !c.getCode().isBlank();
    }

    private boolean isSameCode(Course a, Course b) {
        return hasSameCode(a) && a.getCode().equals(b.getCode());
    }

    private boolean hasTimeConflict(Course a, Course b) {
        for (CourseSchedule sa : a.getSchedules()) {
            for (CourseSchedule sb : b.getSchedules()) {
                if (sa.getDay() == sb.getDay()) {
                    int startA = toMinutes(sa.getStartTime());
                    int endA   = toMinutes(sa.getEndTime());
                    int startB = toMinutes(sb.getStartTime());
                    int endB   = toMinutes(sb.getEndTime());
                    if (startA < endB && endA > startB) return true;
                }
            }
        }
        return false;
    }

    private int toMinutes(String time) {
        String[] parts = time.split(":");
        return Integer.parseInt(parts[0]) * 60 + Integer.parseInt(parts[1]);
    }
}
