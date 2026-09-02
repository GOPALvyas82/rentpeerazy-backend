package com.rentpeeasy.backend.dto;

public record LocationSelectionDto(
        Long stateId,
        String stateName,
        Long cityId,
        String cityName,
        Long areaId,
        String areaName,
        Long subAreaId,
        String subAreaName
) {
}