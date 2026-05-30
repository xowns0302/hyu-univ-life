package com.hyu.coursescheduler.repository;

import com.hyu.coursescheduler.entity.Course;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

public class CourseSpec {

    public static Specification<Course> withFilters(
            String search, String college, String department, Integer credits,
            String courseType, String grade, String teachingMethod, String semester) {
        return Specification
                .where(hasSearch(search))
                .and(hasCollege(college))
                .and(hasDepartment(department))
                .and(hasCredits(credits))
                .and(hasCourseType(courseType))
                .and(hasGrade(grade))
                .and(hasTeachingMethod(teachingMethod))
                .and(hasSemester(semester));
    }

    private static Specification<Course> hasSearch(String search) {
        if (!StringUtils.hasText(search)) return null;
        return (root, query, cb) -> {
            String pattern = "%" + search.toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("name")), pattern),
                    cb.like(cb.lower(root.get("professor")), pattern),
                    cb.like(cb.lower(root.get("code")), pattern),
                    cb.like(cb.lower(root.get("classNo")), pattern)
            );
        };
    }

    private static Specification<Course> hasCollege(String college) {
        if (!StringUtils.hasText(college)) return null;
        return (root, query, cb) -> cb.equal(root.get("college"), college);
    }

    private static Specification<Course> hasDepartment(String department) {
        if (!StringUtils.hasText(department)) return null;
        return (root, query, cb) -> cb.equal(root.get("department"), department);
    }

    private static Specification<Course> hasCredits(Integer credits) {
        if (credits == null) return null;
        return (root, query, cb) -> cb.equal(root.get("credits"), credits);
    }

    private static Specification<Course> hasCourseType(String courseType) {
        if (!StringUtils.hasText(courseType)) return null;
        return (root, query, cb) -> cb.equal(root.get("courseType"), courseType);
    }

    private static Specification<Course> hasGrade(String grade) {
        if (!StringUtils.hasText(grade)) return null;
        return (root, query, cb) -> cb.equal(root.get("grade"), grade);
    }

    private static Specification<Course> hasTeachingMethod(String teachingMethod) {
        if (!StringUtils.hasText(teachingMethod)) return null;
        return (root, query, cb) -> cb.equal(root.get("teachingMethod"), teachingMethod);
    }

    private static Specification<Course> hasSemester(String semester) {
        if (!StringUtils.hasText(semester)) return null;
        return (root, query, cb) -> cb.equal(root.get("semester"), semester);
    }
}
