package com.rentpeeasy.backend.controller;

import com.rentpeeasy.backend.dto.LocationAreaDto;
import com.rentpeeasy.backend.dto.LocationOptionDto;
import com.rentpeeasy.backend.service.LocationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/locations")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @GetMapping("/states")
    public ResponseEntity<List<LocationOptionDto>> getStates() {
        return ResponseEntity.ok(
                locationService.getStates()
        );
    }

    @GetMapping("/cities")
    public ResponseEntity<List<LocationOptionDto>> getCities(
            @RequestParam Long stateId
    ) {
        return ResponseEntity.ok(
                locationService.getCities(stateId)
        );
    }

    @GetMapping("/areas")
    public ResponseEntity<List<LocationAreaDto>> getAreas(
            @RequestParam Long cityId
    ) {
        return ResponseEntity.ok(
                locationService.getAreas(cityId)
        );
    }

    @GetMapping("/sub-areas")
    public ResponseEntity<List<LocationOptionDto>> getSubAreas(
            @RequestParam Long areaId
    ) {
        return ResponseEntity.ok(
                locationService.getSubAreas(areaId)
        );
    }
}