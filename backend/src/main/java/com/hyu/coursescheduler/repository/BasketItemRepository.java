package com.hyu.coursescheduler.repository;

import com.hyu.coursescheduler.entity.BasketItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BasketItemRepository extends JpaRepository<BasketItem, UUID> {

    List<BasketItem> findByUserIdOrderByPriorityOrder(UUID userId);

    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);

    void deleteByUserIdAndCourseId(UUID userId, UUID courseId);

    @Query("SELECT MAX(b.priorityOrder) FROM BasketItem b WHERE b.user.id = :userId")
    Optional<Integer> findMaxPriorityOrderByUserId(@Param("userId") UUID userId);
}
