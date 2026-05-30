package com.hyu.coursescheduler.controller;

import com.hyu.coursescheduler.dto.request.ReviewCreateRequest;
import com.hyu.coursescheduler.dto.response.PageResponse;
import com.hyu.coursescheduler.dto.response.ReviewResponse;
import com.hyu.coursescheduler.repository.UserRepository;
import com.hyu.coursescheduler.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final UserRepository userRepository;

    @GetMapping("/courses/{courseId}/reviews")
    public PageResponse<ReviewResponse> getReviews(
            @PathVariable UUID courseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return reviewService.getReviews(courseId, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
    }

    @PostMapping("/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse createReview(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ReviewCreateRequest req
    ) {
        UUID userId = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow().getId();
        return reviewService.createReview(userId, req);
    }
}
