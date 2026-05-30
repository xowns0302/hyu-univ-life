package com.hyu.coursescheduler.repository;

import com.hyu.coursescheduler.entity.BasketItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BasketItemRepository extends JpaRepository<BasketItem, UUID> {

    List<BasketItem> findByUserIdOrderByPriorityOrder(UUID userId);

    Optional<BasketItem> findByUserIdAndCourseId(UUID userId, UUID courseId);

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    void deleteByUserIdAndCourseId(UUID userId, UUID courseId);

    @Query("SELECT MAX(b.priorityOrder) FROM BasketItem b WHERE b.user.id = :userId")
    Optional<Integer> findMaxPriorityOrderByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query("DELETE FROM BasketItem b WHERE b.user.id = :userId")
    void deleteAllByUserId(@Param("userId") UUID userId);
}
