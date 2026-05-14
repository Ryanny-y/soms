package com.soms.backend.admin;

import com.soms.backend.domain.Records.AttendanceBatchRequest;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.AttendanceRosterItem;
import com.soms.backend.domain.Records.AttendanceStatusRequest;
import com.soms.backend.domain.Records.AuditLog;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.FeedbackEvaluationsData;
import com.soms.backend.domain.Records.MembershipRequest;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.Records.ReportsInsightsData;
import com.soms.backend.domain.Records.ReviewRequest;
import com.soms.backend.domain.Records.UserSummary;
import com.soms.backend.domain.EventStatus;
import jakarta.servlet.http.HttpServletRequest;
import com.soms.backend.dashboard.DashboardService;
import com.soms.backend.feedback.FeedbackService;
import com.soms.backend.member.MembershipRequestService;
import com.soms.backend.upload.UploadStorageService;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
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
    private final DashboardService dashboardService;
    private final AdminOrganizationService adminOrganizationService;
    private final AdminEventService adminEventService;
    private final AttendanceAnalyticsService attendanceAnalyticsService;
    private final AttendanceRecordingService attendanceRecordingService;
    private final AuditLogService auditLogService;
    private final FeedbackService feedbackService;
    private final MembershipRequestService membershipRequestService;
    private final ReportsService reportsService;
    private final UploadStorageService uploadStorageService;

    public AdminController(
            DashboardService dashboardService,
            AdminOrganizationService adminOrganizationService,
            AdminEventService adminEventService,
            AttendanceAnalyticsService attendanceAnalyticsService,
            AttendanceRecordingService attendanceRecordingService,
            AuditLogService auditLogService,
            FeedbackService feedbackService,
            MembershipRequestService membershipRequestService,
            ReportsService reportsService,
            UploadStorageService uploadStorageService
    ) {
        this.dashboardService = dashboardService;
        this.adminOrganizationService = adminOrganizationService;
        this.adminEventService = adminEventService;
        this.attendanceAnalyticsService = attendanceAnalyticsService;
        this.attendanceRecordingService = attendanceRecordingService;
        this.auditLogService = auditLogService;
        this.feedbackService = feedbackService;
        this.membershipRequestService = membershipRequestService;
        this.reportsService = reportsService;
        this.uploadStorageService = uploadStorageService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return dashboardService.dashboard();
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() {
        return adminOrganizationService.findAll();
    }

    @PostMapping(value = "/organizations", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Organization createOrganization(@RequestBody Organization organization, Authentication authentication, HttpServletRequest request) {
        Organization created = adminOrganizationService.create(organization);
        auditLogService.record(authentication, "create", "organization", created.id(), created.name(), request);
        return created;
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
            @RequestParam(required = false) MultipartFile logo,
            Authentication authentication,
            HttpServletRequest request
    ) throws IOException {
        String logoUrl = logo == null || logo.isEmpty() ? null : uploadStorageService.storeImage(logo);
        Organization created = adminOrganizationService.create(
                organizationFromForm(name, abbreviation, description, null, category, academicProgram, facultyAdviser, facultyContact, mission, vision),
                logoUrl
        );
        auditLogService.record(authentication, "create", "organization", created.id(), created.name(), request);
        return created;
    }

    @GetMapping("/organizations/{id}")
    public Organization organization(@PathVariable String id) {
        return adminOrganizationService.findById(id);
    }

    @PutMapping(value = "/organizations/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Organization updateOrganization(@PathVariable String id, @RequestBody Organization organization, Authentication authentication, HttpServletRequest request) {
        Organization updated = adminOrganizationService.update(id, organization);
        auditLogService.record(authentication, "update", "organization", updated.id(), updated.name(), request);
        return updated;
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
            @RequestParam(required = false) MultipartFile logo,
            Authentication authentication,
            HttpServletRequest request
    ) throws IOException {
        String logoUrl = logo == null || logo.isEmpty() ? null : uploadStorageService.storeImage(logo);
        Organization updated = adminOrganizationService.update(
                id,
                organizationFromForm(name, abbreviation, description, null, category, academicProgram, facultyAdviser, facultyContact, mission, vision),
                logoUrl
        );
        auditLogService.record(authentication, "update", "organization", updated.id(), updated.name(), request);
        return updated;
    }

    @DeleteMapping("/organizations/{id}")
    public Map<String, String> deleteOrganization(@PathVariable String id, Authentication authentication, HttpServletRequest request) {
        Organization organization = adminOrganizationService.findById(id);
        if (!adminOrganizationService.delete(id)) {
            throw new IllegalArgumentException("Organization not found");
        }
        auditLogService.record(authentication, "delete", "organization", organization.id(), organization.name(), request);
        return Map.of("status", "deleted", "id", id);
    }

    @GetMapping("/organizations/{id}/membership-requests")
    public List<MembershipRequest> membershipRequests(@PathVariable String id, @RequestParam(defaultValue = "pending") String status) {
        return membershipRequestService.requestsForOrganization(id, status);
    }

    @GetMapping("/organizations/{id}/members")
    public List<UserSummary> organizationMembers(@PathVariable String id) {
        return membershipRequestService.activeMembersForOrganization(id);
    }

    @DeleteMapping("/organizations/{organizationId}/members/{userId}")
    public Map<String, String> removeOrganizationMember(
            @PathVariable String organizationId,
            @PathVariable String userId,
            Authentication authentication,
            HttpServletRequest request
    ) {
        UserSummary member = membershipRequestService.removeActiveMember(organizationId, userId, authentication.getName());
        auditLogService.record(authentication, "membership_remove", "organization", organizationId, member.fullName(), request);
        return Map.of("status", "removed", "userId", userId);
    }

    @PostMapping("/organizations/{organizationId}/membership-requests/{requestId}/approve")
    public MembershipRequest approveMembershipRequest(
            @PathVariable String organizationId,
            @PathVariable String requestId,
            @RequestBody(required = false) ReviewRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        MembershipRequest approved = membershipRequestService.approve(organizationId, requestId, authentication.getName(), request);
        auditLogService.record(authentication, "membership_approve", "organization", organizationId, approved.user().fullName(), httpRequest);
        return approved;
    }

    @PostMapping("/organizations/{organizationId}/membership-requests/{requestId}/reject")
    public MembershipRequest rejectMembershipRequest(
            @PathVariable String organizationId,
            @PathVariable String requestId,
            @RequestBody(required = false) ReviewRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        MembershipRequest rejected = membershipRequestService.reject(organizationId, requestId, authentication.getName(), request);
        auditLogService.record(authentication, "membership_reject", "organization", organizationId, rejected.user().fullName(), httpRequest);
        return rejected;
    }

    @GetMapping("/events")
    public List<Event> events() {
        return adminEventService.findAll();
    }

    @PostMapping(value = "/events", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Event createEvent(@RequestBody Event event, Authentication authentication, HttpServletRequest request) {
        Event created = adminEventService.create(event);
        auditLogService.record(authentication, "create", "event", created.id(), created.title(), request);
        return created;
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
            @RequestParam(required = false) MultipartFile banner,
            Authentication authentication,
            HttpServletRequest request
    ) throws IOException {
        String bannerUrl = banner == null || banner.isEmpty() ? null : uploadStorageService.storeImage(banner);
        Event created = adminEventService.create(
                eventFromForm(organizationId, title, subtitle, description, eventDate, startTime, endTime, venue, status, maxParticipants, membersOnly, null),
                bannerUrl
        );
        auditLogService.record(authentication, "create", "event", created.id(), created.title(), request);
        return created;
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id) {
        return adminEventService.findById(id);
    }

    @PutMapping(value = "/events/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Event updateEvent(@PathVariable String id, @RequestBody Event event, Authentication authentication, HttpServletRequest request) {
        Event updated = adminEventService.update(id, event);
        auditLogService.record(authentication, "update", "event", updated.id(), updated.title(), request);
        return updated;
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
            @RequestParam(required = false) MultipartFile banner,
            Authentication authentication,
            HttpServletRequest request
    ) throws IOException {
        String bannerUrl = banner == null || banner.isEmpty() ? null : uploadStorageService.storeImage(banner);
        Event updated = adminEventService.update(
                id,
                eventFromForm(organizationId, title, subtitle, description, eventDate, startTime, endTime, venue, status, maxParticipants, membersOnly, null),
                bannerUrl
        );
        auditLogService.record(authentication, "update", "event", updated.id(), updated.title(), request);
        return updated;
    }

    @DeleteMapping("/events/{id}")
    public Map<String, String> deleteEvent(@PathVariable String id, Authentication authentication, HttpServletRequest request) {
        Event event = adminEventService.findById(id);
        if (!adminEventService.delete(id)) {
            throw new IllegalArgumentException("Event not found");
        }
        auditLogService.record(authentication, "delete", "event", event.id(), event.title(), request);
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
            @RequestBody AttendanceStatusRequest attendanceRequest,
            Authentication authentication,
            HttpServletRequest request
    ) {
        AttendanceRosterItem updated = attendanceRecordingService.mark(eventId, userId, attendanceRequest);
        auditLogService.record(authentication, "attendance_update", "event", eventId, updated.fullName(), request);
        return updated;
    }

    @PutMapping("/attendance/events/{eventId}/roster")
    public List<AttendanceRosterItem> markAttendanceBatch(
            @PathVariable String eventId,
            @RequestBody AttendanceBatchRequest attendanceRequest,
            Authentication authentication,
            HttpServletRequest request
    ) {
        List<AttendanceRosterItem> roster = attendanceRecordingService.markBatch(eventId, attendanceRequest);
        auditLogService.record(authentication, "attendance_update", "event", eventId, "batch roster", request);
        return roster;
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> auditLogs() {
        return auditLogService.findAll();
    }

    @GetMapping("/feedback/evaluations")
    public FeedbackEvaluationsData feedbackEvaluations() {
        return feedbackService.adminEvaluations();
    }

    @GetMapping("/reports/insights")
    public ReportsInsightsData reportInsights(@RequestParam(defaultValue = "all") String range) {
        return reportsService.insights(range);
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
