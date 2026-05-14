export type Role = 'ADMIN' | 'MEMBER'

export type User = {
  id: string
  fullName: string
  email: string
  studentId?: string
  role: Role
  program?: string
  yearLevel?: number
  isActive: boolean
}

export type Organization = {
  id: string
  name: string
  abbreviation: string
  description: string
  logoUrl: string
  category: string
  academicProgram?: string
  facultyAdviser?: string
  facultyContact?: string
  mission?: string
  vision?: string
  totalMembers: number
  activeMembers: number
}

export type UserSummary = {
  id: string
  fullName: string
  email: string
  studentId?: string
  program?: string
  yearLevel?: number
}

export type MembershipStatus = 'pending' | 'active' | 'rejected'

export type MembershipRequest = {
  id: string
  organization: Organization
  user: UserSummary
  status: MembershipStatus
  requestMessage?: string
  reviewNote?: string
  createdAt?: string
  reviewedAt?: string
}

export type OrganizationDiscoveryItem = {
  organization: Organization
  membershipStatus?: MembershipStatus
}

export type EventStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'

export type EventItem = {
  id: string
  organizationId: string
  organizationName: string
  organizationAbbreviation: string
  organizationLogoUrl: string
  title: string
  subtitle: string
  description: string
  eventDate: string
  startTime: string
  endTime: string
  venue: string
  status: EventStatus
  maxParticipants: number
  registeredCount: number
  attendanceCount: number
  bannerUrl: string
  membersOnly: boolean
}

export type Activity = {
  id: string
  message: string
  timeAgo: string
}

export type AuditLog = {
  id: string
  message: string
  actorName?: string
  actorEmail?: string
  action: string
  entityType?: string
  entityId?: string
  details?: string
  ipAddress?: string
  createdAt?: string
  timeAgo: string
}

export type AttendanceRanking = {
  organization: Organization
  rank: number
  attendanceRate: number
  totalEvents: number
  uniqueAttendees: number
  averagePerEvent: number
}

export type AttendanceStatus = 'present' | 'absent'

export type AttendanceRosterItem = {
  userId: string
  fullName: string
  email: string
  studentId?: string
  program?: string
  yearLevel?: number
  status: AttendanceStatus
  checkedInAt?: string
}

export type DashboardSummary = {
  organizations: number
  totalEvents: number
  activeMembers: number
  ongoingEvents: number
}

export type DashboardData = {
  summary: DashboardSummary
  topOrganizations: Organization[]
  upcomingEvents: EventItem[]
  activity: Activity[]
}

export type StudentPortalSummary = {
  organizations: number
  totalEvents: number
}

export type StudentPortalData = {
  summary: StudentPortalSummary
  organizations: Organization[]
  upcomingEvents: EventItem[]
  activity: Activity[]
}

export type FeedbackSummary = {
  totalResponses: number
  averageRating: number
  evaluatedEvents: number
  flaggedComments: number
}

export type FeedbackRatingBreakdown = {
  rating: number
  count: number
}

export type FeedbackResponse = {
  id: string
  respondentName: string
  rating: number
  comment?: string
  submittedAt: string
  flagged: boolean
}

export type EventEvaluationSummary = {
  event: EventItem
  responseCount: number
  averageRating: number
  sentiment: 'positive' | 'mixed' | 'needs_attention'
  ratingBreakdown: FeedbackRatingBreakdown[]
  comments: FeedbackResponse[]
}

export type FeedbackEvaluationsData = {
  summary: FeedbackSummary
  evaluations: EventEvaluationSummary[]
}

export type MemberFeedbackEvent = {
  event: EventItem
  submitted: boolean
  rating?: number
  comment?: string
}

export type FeedbackSubmissionRequest = {
  rating: number
  comment?: string
}
