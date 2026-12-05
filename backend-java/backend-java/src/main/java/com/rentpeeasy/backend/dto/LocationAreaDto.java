package com.rentpeeasy.backend.dto;

import java.util.List;

public record LocationAreaDto(
        Long id,
        String name,
        List<LocationOptionDto> subAreas
) {
}