package com.hyu.coursescheduler.controller;

import com.hyu.coursescheduler.dto.request.BasketAddRequest;
import com.hyu.coursescheduler.dto.request.BasketReorderRequest;
import com.hyu.coursescheduler.dto.response.BasketItemResponse;
import com.hyu.coursescheduler.repository.UserRepository;
import com.hyu.coursescheduler.service.BasketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/basket")
@RequiredArgsConstructor
public class BasketController {

    private final BasketService basketService;
    private final UserRepository userRepository;

    @GetMapping
    public List<BasketItemResponse> getBasket(@AuthenticationPrincipal UserDetails userDetails) {
        return basketService.getBasket(resolveUserId(userDetails));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BasketItemResponse addToBasket(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BasketAddRequest req
    ) {
        return basketService.addToBasket(resolveUserId(userDetails), req);
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BasketReorderRequest req
    ) {
        basketService.reorder(resolveUserId(userDetails), req);
    }

    @DeleteMapping("/{courseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable UUID courseId
    ) {
        basketService.removeFromBasket(resolveUserId(userDetails), courseId);
    }

    private UUID resolveUserId(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow().getId();
    }
}
