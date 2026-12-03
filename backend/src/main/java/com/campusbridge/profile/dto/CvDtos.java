package com.campusbridge.profile.dto;

import java.time.Instant;
import java.util.UUID;

public final class CvDtos {

    private CvDtos() {
    }

    public record CvFileResponse(UUID id, String fileName, long sizeBytes, String contentType, Instant uploadedAt) {
    }
}
