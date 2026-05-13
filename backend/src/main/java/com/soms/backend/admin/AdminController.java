package com.soms.backend.admin;

import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AttendanceBatchRequest;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.AttendanceRosterItem;
import com.soms.backend.domain.Records.AttendanceStatusRequest;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.EventStatus;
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
    private final AdminEventService adminEventService;
    private final AttendanceAnalyticsService attendanceAnalyticsService;
    private final AttendanceRecordingService attendanceRecordingService;
    private final UploadStorageService uploadStorageService;

    public AdminController(
            DemoDataService demoDataService,
            AdminDashboardService adminDashboardService,
            AdminOrganizationService adminOrganizationService,
            AdminEventService adminEventService,
            AttendanceAnalyticsService attendanceAnalyticsService,
            AttendanceRecordingService attendanceRecordingService,
            UploadStorageService uploadStorageService
    ) {
        this.demoDataService = demoDataService;
        this.adminDashboardService = adminDashboardService;
        this.adminOrganizationService = adminOrganizationService;
        this.adminEventService = adminEventService;
        this.attendanceAnalyticsService = attendanceAnalyticsService;
        this.attendanceRecordingService = attendanceRecordingService;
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
        return adminEventService.findAll();
    }

    @PostMapping(value = "/events", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Event createEvent(@RequestBody Event event) {
        return adminEventService.create(event);
    }

    @PostMapping(value = "/events", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Event createEvent(
            @RequestParam String organizationId,
            @RequestParam String title,
            @RequestParam(required = false) String subtitle,
            @RequestParam(required = false) String description,
            @RequestParam String eventDate,
            @RequestParam(required = false) String startTime,
            @RequestParam(required = false) String endTime,
            @RequestParam(required = false) String venue,
            @RequestParam(required = false) EventStatus status,
            @RequestParam(defaultValue = "0") int maxParticipants,
            @RequestParam(defaultValue = "false") boolean membersOnly,
            @RequestParam(required = false) MultipartFile banner
    ) throws IOException {
        String bannerUrl = banner == null || banner.isEmpty() ? null : uploadStorageService.storeImage(banner);
        return adminEventService.create(
                eventFromForm(organizationId, title, subtitle, description, eventDate, startTime, endTime, venue, status, maxParticipants, membersOnly, null),
                bannerUrl
        );
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id) {
        return adminEventService.findById(id);
    }

    @PutMapping(value = "/events/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Event updateEvent(@PathVariable String id, @RequestBody Event event) {
        return adminEventService.update(id, event);
    }

    @PutMapping(value = "/events/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Event updateEvent(
            @PathVariable String id,
            @RequestParam String organizationId,
            @RequestParam String title,
            @RequestParam(required = false) String subtitle,
            @RequestParam(required = false) String description,
            @RequestParam String eventDate,
            @RequestParam(required = false) String startTime,
            @RequestParam(required = false) String endTime,
            @RequestParam(required = false) String venue,
            @RequestParam(required = false) EventStatus status,
            @RequestParam(defaultValue = "0") int maxParticipants,
            @RequestParam(defaultValue = "false") boolean membersOnly,
            @RequestParam(required = false) MultipartFile banner
    ) throws IOException {
        String bannerUrl = banner == null || banner.isEmpty() ? null : uploadStorageService.storeImage(banner);
        return adminEventService.update(
                id,
                eventFromForm(organizationId, title, subtitle, description, eventDate, startTime, endTime, venue, status, maxParticipants, membersOnly, null),
                bannerUrl
        );
    }

    @DeleteMapping("/events/{id}")
    public Map<String, String> deleteEvent(@PathVariable String id) {
        if (!adminEventService.delete(id)) {
            throw new IllegalArgumentException("Event not found");
        }
        return Map.of("status", "deleted", "id", id);
    }

    @GetMapping("/attendance/organizations")
    public List<AttendanceRanking> attendanceOrganizations() {
        return attendanceAnalyticsService.organizationRankings();
    }

    @GetMapping("/attendance/organizations/{organizationId}/events")
    public List<Event> attendanceEvents(@PathVariable String organizationId) {
        return attendanceAnalyticsService.eventsByOrganization(organizationId);
    }

    @GetMapping("/attendance/events/{eventId}/roster")
    public List<AttendanceRosterItem> attendanceRoster(@PathVariable String eventId) {
        return attendanceRecordingService.roster(eventId);
    }

    @PutMapping("/attendance/events/{eventId}/users/{userId}")
    public AttendanceRosterItem markAttendance(
            @PathVariable String eventId,
            @PathVariable String userId,
            @RequestBody AttendanceStatusRequest request
    ) {
        return attendanceRecordingService.mark(eventId, userId, request);
    }

    @PutMapping("/attendance/events/{eventId}/roster")
    public List<AttendanceRosterItem> markAttendanceBatch(
            @PathVariable String eventId,
            @RequestBody AttendanceBatchRequest request
    ) {
        return attendanceRecordingService.markBatch(eventId, request);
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

    private Event eventFromForm(
            String organizationId,
            String title,
            String subtitle,
            String description,
            String eventDate,
            String startTime,
            String endTime,
            String venue,
            EventStatus status,
            int maxParticipants,
            boolean membersOnly,
            String bannerUrl
    ) {
        return new Event(
                null,
                organizationId,
                null,
                null,
                null,
                title,
                subtitle,
                description,
                eventDate,
                startTime,
                endTime,
                venue,
                status == null ? EventStatus.UPCOMING : status,
                maxParticipants,
                0,
                0,
                bannerUrl,
                membersOnly
        );
    }
}
