package com.hyu.coursescheduler.controller;

import com.hyu.coursescheduler.dto.request.WizardGenerateRequest;
import com.hyu.coursescheduler.dto.response.TimetableResponse;
import com.hyu.coursescheduler.dto.response.WizardGenerateResponse;
import com.hyu.coursescheduler.repository.UserRepository;
import com.hyu.coursescheduler.service.TimetableService;
import com.hyu.coursescheduler.service.WizardGenerateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/timetable")
@RequiredArgsConstructor
public class TimetableController {

    private final TimetableService timetableService;
    private final WizardGenerateService wizardGenerateService;
    private final UserRepository userRepository;

    @PostMapping("/generate")
    public TimetableResponse generate(@AuthenticationPrincipal UserDetails userDetails) {
        UUID userId = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow().getId();
        return timetableService.generate(userId);
    }

    @PostMapping("/wizard")
    public WizardGenerateResponse wizard(@Valid @RequestBody WizardGenerateRequest req) {
        return wizardGenerateService.generate(req);
    }
}
