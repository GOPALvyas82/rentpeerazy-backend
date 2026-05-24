package com.rentpeeasy.backend.controller;

import com.rentpeeasy.backend.dto.AdminStatsDto;
import com.rentpeeasy.backend.dto.UserDto;
import com.rentpeeasy.backend.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    /** GET /api/admin/stats */
    @GetMapping("/stats")
    public ResponseEntity<AdminStatsDto> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    /** GET /api/admin/users */
    @GetMapping("/users")
    public ResponseEntity<List<UserDto>> getAllUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    /** PATCH /api/admin/users/:id/role  body: { "role": "OWNER" } */
    @PatchMapping("/users/{id}/role")
    public ResponseEntity<UserDto> updateRole(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(adminService.updateUserRole(id, body.get("role")));
    }
}