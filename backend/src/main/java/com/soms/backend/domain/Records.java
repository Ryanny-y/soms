package com.soms.backend.domain;

public final class Records {
    private Records() {
    }

    public record User(
            String id,
            String fullName,
            String email,
            String studentId,
            UserRole role,
            String program,
            Integer yearLevel,
            boolean active
    ) {
    }

    public record Organization(
            String id,
            String name,
            String abbreviation,
            String description,
            String logoUrl,
            String category,
            String academicProgram,
            String facultyAdviser,
            String facultyContact,
            String mission,
            String vision,
            int totalMembers,
            int activeMembers
    ) {
    }

    public record UserSummary(
            String id,
            String fullName,
            String email,
            String studentId,
            String program,
            Integer yearLevel
    ) {
    }

    public record MembershipRequest(
            String id,
            Organization organization,
            UserSummary user,
            String status,
            String requestMessage,
            String reviewNote,
            String createdAt,
            String reviewedAt
    ) {
    }

    public record OrganizationDiscoveryItem(
            Organization organization,
            String membershipStatus
    ) {
    }

    public record JoinRequest(String message) {
    }

    public record ReviewRequest(String note) {
    }

    public record Event(
            String id,
            String organizationId,
            String organizationName,
            String organizationAbbreviation,
            String organizationLogoUrl,
            String title,
            String subtitle,
            String description,
            String eventDate,
            String startTime,
            String endTime,
            String venue,
            EventStatus status,
            int maxParticipants,
            int registeredCount,
            int attendanceCount,
            String bannerUrl,
            boolean membersOnly
    ) {
    }

    public record Activity(String id, String message, String timeAgo) {
    }

    public record AuditLog(
            String id,
            String message,
            String actorName,
            String actorEmail,
            String action,
            String entityType,
            String entityId,
            String details,
            String ipAddress,
            String createdAt,
            String timeAgo
    ) {
    }

    public record AttendanceRanking(
            Organization organization,
            int rank,
            int attendanceRate,
            int totalEvents,
            int uniqueAttendees,
            int averagePerEvent
    ) {
    }

    public record AttendanceRosterItem(
            String userId,
            String fullName,
            String email,
            String studentId,
            String program,
            Integer yearLevel,
            String status,
            String checkedInAt
    ) {
    }

    public record AttendanceStatusRequest(String status) {
    }

    public record AttendanceBatchRequest(java.util.List<AttendanceUserStatus> records) {
    }

    public record AttendanceUserStatus(String userId, String status) {
    }
}
