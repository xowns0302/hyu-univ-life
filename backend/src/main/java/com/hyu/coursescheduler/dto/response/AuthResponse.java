package com.hyu.coursescheduler.dto.response;

import java.util.UUID;

public record AuthResponse(
        String token,
        String tokenType,
        UUID userId,
        String username,
        String email
) {
    public static AuthResponse of(String token, UUID userId, String username, String email) {
        return new AuthResponse(token, "Bearer", userId, username, email);
    }
}
