package com.hyu.coursescheduler.repository;

import com.hyu.coursescheduler.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CourseRepository extends JpaRepository<Course, UUID>, JpaSpecificationExecutor<Course> {

    @Query("SELECT DISTINCT c.college FROM Course c WHERE c.college IS NOT NULL AND c.college <> '' ORDER BY c.college")
    List<String> findDistinctColleges();

    @Query("SELECT DISTINCT c.department FROM Course c WHERE c.college = :college AND c.department IS NOT NULL AND c.department <> '' ORDER BY c.department")
    List<String> findDepartmentsByCollege(@Param("college") String college);

    @Query("SELECT DISTINCT c.department FROM Course c WHERE c.department IS NOT NULL AND c.department <> '' ORDER BY c.department")
    List<String> findDistinctDepartments();

    @Query("SELECT DISTINCT c.courseType FROM Course c WHERE c.courseType IS NOT NULL AND c.courseType <> '' ORDER BY c.courseType")
    List<String> findDistinctCourseTypes();

    @Query("SELECT DISTINCT c.grade FROM Course c WHERE c.grade IS NOT NULL AND c.grade <> '' ORDER BY c.grade")
    List<String> findDistinctGrades();

    @Query("SELECT DISTINCT c.semester FROM Course c WHERE c.semester IS NOT NULL AND c.semester <> '' ORDER BY c.semester DESC")
    List<String> findDistinctSemesters();
}
