package com.soms.backend.admin;

import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.service.DemoDataService;
import com.soms.backend.upload.UploadStorageService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final DemoDataService demoDataService;
    private final AdminDashboardService adminDashboardService;
    private final AdminOrganizationService adminOrganizationService;
    private final UploadStorageService uploadStorageService;

    public AdminController(
            DemoDataService demoDataService,
            AdminDashboardService adminDashboardService,
            AdminOrganizationService adminOrganizationService,
            UploadStorageService uploadStorageService
    ) {
        this.demoDataService = demoDataService;
        this.adminDashboardService = adminDashboardService;
        this.adminOrganizationService = adminOrganizationService;
        this.uploadStorageService = uploadStorageService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return adminDashboardService.dashboard();
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() {
        return adminOrganizationService.findAll();
    }

    @PostMapping(value = "/organizations", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Organization createOrganization(@RequestBody Organization organization) {
        return adminOrganizationService.create(organization);
    }

    @PostMapping(value = "/organizations", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Organization createOrganization(
            @RequestParam String name,
            @RequestParam String abbreviation,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String academicProgram,
            @RequestParam(required = false) String facultyAdviser,
            @RequestParam(required = false) String facultyContact,
            @RequestParam(required = false) String mission,
            @RequestParam(required = false) String vision,
            @RequestParam(required = false) MultipartFile logo
    ) throws IOException {
        String logoUrl = logo == null || logo.isEmpty() ? null : uploadStorageService.storeImage(logo);
        return adminOrganizationService.create(
                organizationFromForm(name, abbreviation, description, null, category, academicProgram, facultyAdviser, facultyContact, mission, vision),
                logoUrl
        );
    }

    @GetMapping("/organizations/{id}")
    public Organization organization(@PathVariable String id) {
        return adminOrganizationService.findById(id);
    }

    @PutMapping(value = "/organizations/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Organization updateOrganization(@PathVariable String id, @RequestBody Organization organization) {
        return adminOrganizationService.update(id, organization);
    }

    @PutMapping(value = "/organizations/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Organization updateOrganization(
            @PathVariable String id,
            @RequestParam String name,
            @RequestParam String abbreviation,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String academicProgram,
            @RequestParam(required = false) String facultyAdviser,
            @RequestParam(required = false) String facultyContact,
            @RequestParam(required = false) String mission,
            @RequestParam(required = false) String vision,
            @RequestParam(required = false) MultipartFile logo
    ) throws IOException {
        String logoUrl = logo == null || logo.isEmpty() ? null : uploadStorageService.storeImage(logo);
        return adminOrganizationService.update(
                id,
                organizationFromForm(name, abbreviation, description, null, category, academicProgram, facultyAdviser, facultyContact, mission, vision),
                logoUrl
        );
    }

    @DeleteMapping("/organizations/{id}")
    public Map<String, String> deleteOrganization(@PathVariable String id) {
        if (!adminOrganizationService.delete(id)) {
            throw new IllegalArgumentException("Organization not found");
        }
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

    private Organization organizationFromForm(
            String name,
            String abbreviation,
            String description,
            String logoUrl,
            String category,
            String academicProgram,
            String facultyAdviser,
            String facultyContact,
            String mission,
            String vision
    ) {
        return new Organization(
                null,
                name,
                abbreviation,
                description,
                logoUrl,
                category,
                academicProgram,
                facultyAdviser,
                facultyContact,
                mission,
                vision,
                0,
                0
        );
    }
}
