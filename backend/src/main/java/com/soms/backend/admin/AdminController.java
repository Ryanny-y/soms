package com.soms.backend.admin;

import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.UserRole;
import com.soms.backend.service.DemoDataService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final DemoDataService demoDataService;
    private final AdminDashboardService adminDashboardService;

    public AdminController(DemoDataService demoDataService, AdminDashboardService adminDashboardService) {
        this.demoDataService = demoDataService;
        this.adminDashboardService = adminDashboardService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return adminDashboardService.dashboard();
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() {
        return demoDataService.organizations();
    }

    @PostMapping("/organizations")
    public Organization createOrganization(@RequestBody Organization organization) {
        return demoDataService.createOrganization(organization);
    }

    @GetMapping("/organizations/{id}")
    public Organization organization(@PathVariable String id) {
        return demoDataService.organizations().stream()
                .filter(organization -> organization.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Organization not found"));
    }

    @PutMapping("/organizations/{id}")
    public Organization updateOrganization(@PathVariable String id, @RequestBody Organization organization) {
        return organization;
    }

    @DeleteMapping("/organizations/{id}")
    public Map<String, String> deleteOrganization(@PathVariable String id) {
        return Map.of("status", "deleted", "id", id);
    }

    @GetMapping("/events")
    public List<Event> events() {
        return demoDataService.events();
    }

    @PostMapping("/events")
    public Event createEvent(@RequestBody Event event) {
        return event;
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id) {
        return demoDataService.events().stream()
                .filter(event -> event.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));
    }

    @PutMapping("/events/{id}")
    public Event updateEvent(@PathVariable String id, @RequestBody Event event) {
        return event;
    }

    @DeleteMapping("/events/{id}")
    public Map<String, String> deleteEvent(@PathVariable String id) {
        return Map.of("status", "deleted", "id", id);
    }

    @GetMapping("/attendance/organizations")
    public List<AttendanceRanking> attendanceOrganizations() {
        return demoDataService.attendanceRankings();
    }

    @GetMapping("/attendance/organizations/{organizationId}/events")
    public List<Event> attendanceEvents(@PathVariable String organizationId) {
        return demoDataService.events().stream()
                .filter(event -> event.organizationId().equals(organizationId))
                .toList();
    }

    @GetMapping("/audit-logs")
    public List<Activity> auditLogs() {
        return demoDataService.activities();
    }
}
