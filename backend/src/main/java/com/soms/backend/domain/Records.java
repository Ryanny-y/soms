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

    public record AttendanceRanking(
            Organization organization,
            int rank,
            int attendanceRate,
            int totalEvents,
            int uniqueAttendees,
            int averagePerEvent
    ) {
    }
}
