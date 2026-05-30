package com.hyu.coursescheduler.repository;

import com.hyu.coursescheduler.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    Page<Review> findByCourseIdOrderByCreatedAtDesc(UUID courseId, Pageable pageable);

    List<Review> findByCourseId(UUID courseId);

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    Optional<Review> findByUserIdAndCourseId(UUID userId, UUID courseId);

    @Query("SELECT AVG(r.satisfaction) FROM Review r WHERE r.course.id = :courseId")
    Double avgSatisfactionByCourseId(@Param("courseId") UUID courseId);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.course.id = :courseId")
    Long countByCourseId(@Param("courseId") UUID courseId);

    // code + professor 기반 — 같은 과목/교수의 모든 분반 리뷰 통합
    @Query("SELECT r FROM Review r WHERE r.course.code = :code AND r.course.professor = :professor ORDER BY r.createdAt DESC")
    Page<Review> findByCodeAndProfessorOrderByCreatedAtDesc(@Param("code") String code, @Param("professor") String professor, Pageable pageable);

    @Query("SELECT r FROM Review r WHERE r.course.code = :code AND r.course.professor = :professor")
    List<Review> findByCodeAndProfessor(@Param("code") String code, @Param("professor") String professor);

    @Query("SELECT AVG(r.satisfaction) FROM Review r WHERE r.course.code = :code AND r.course.professor = :professor")
    Double avgSatisfactionByCodeAndProfessor(@Param("code") String code, @Param("professor") String professor);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.course.code = :code AND r.course.professor = :professor")
    Long countByCodeAndProfessor(@Param("code") String code, @Param("professor") String professor);

    @Query("SELECT COUNT(r) > 0 FROM Review r WHERE r.user.id = :userId AND r.course.code = :code AND r.course.professor = :professor")
    boolean existsByUserIdAndCodeAndProfessor(@Param("userId") UUID userId, @Param("code") String code, @Param("professor") String professor);
}
