import type { Activity, AttendanceRanking, EventItem, Organization, User } from '../entities/soms/types'

export const users: User[] = [
  {
    id: 'admin-juan',
    fullName: 'Juan Dela Cruz',
    email: 'juan.delacruz@qcu.edu.ph',
    studentId: 'ADMIN-002',
    role: 'ADMIN',
    isActive: true,
  },
  {
    id: 'member-charlotte',
    fullName: 'Charlotte Torres',
    email: 'charlotte.torres@qcu.edu.ph',
    studentId: '24-0022',
    role: 'MEMBER',
    program: 'BSIS',
    yearLevel: 3,
    isActive: true,
  },
]

export const organizations: Organization[] = [
  {
    id: 'lesit',
    name: 'QCU - League of Excellent Students in Information Technology',
    abbreviation: 'QCU - LESIT',
    description:
      'QCU - LESIT is an BSIT organization committed to empowering students through service, advocacy, and active collaboration with the QC government and youth development programs to build a more progressive and inclusive community.',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=LESIT',
    category: 'Academic',
    academicProgram: 'BSIT',
    totalMembers: 27,
    activeMembers: 22,
  },
  {
    id: 'awscc',
    name: 'AWS Cloud Club - QCU',
    abbreviation: 'AWSCC - QCU',
    description:
      'The AWS Cloud Club - QCU is a pioneering student organization that builds cloud computing skills, fosters innovation, collaboration, and industry engagement through AWS.',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=AWSCC',
    category: 'Special Interest',
    facultyAdviser: 'Dr. Rhonnel S. Paculanan',
    facultyContact: 'ronnelpaculanan@gmail.com',
    mission:
      'We strive to empower students to specialize in their desired field and its practical applications by delivering inclusive educational initiatives.',
    vision:
      'We envision a long-standing community of passionate learners who embrace innovation and leverage cloud technology.',
    totalMembers: 15,
    activeMembers: 12,
  },
  {
    id: 'jpcs',
    name: 'Junior Philippine Computer Society - QCU',
    abbreviation: 'JPCS - QCU',
    description:
      'The JPCS QCU supports Computer Science students by making learning programming enjoyable and leveraging JPCS connections to foster their growth and skill development.',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=JPCS',
    category: 'Academic',
    academicProgram: 'BSCS',
    totalMembers: 8,
    activeMembers: 8,
  },
  {
    id: 'syvsis',
    name: 'QCU - Synergy of Young Visionary Students of Information Systems',
    abbreviation: 'QCU - SYVSIS',
    description:
      'QCU - SYVSIS empowers students to innovate, collaborate, and grow as future IS leaders through a community driven by integrity, diversity, and technology-focused development.',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=SYVSIS',
    category: 'Academic',
    academicProgram: 'BSIS',
    totalMembers: 7,
    activeMembers: 7,
  },
  {
    id: 'css',
    name: 'Creative Student Society',
    abbreviation: 'CSS',
    description: 'No organization description provided yet.',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/svg?seed=CSS',
    category: 'Sports/Recreation',
    totalMembers: 1,
    activeMembers: 1,
  },
]

export const memberOrganizationIds = ['jpcs', 'syvsis', 'lesit']

export const events: EventItem[] = [
  {
    id: 'kiro-agentic',
    organizationId: 'awscc',
    organizationName: 'AWS Cloud Club - QCU',
    organizationAbbreviation: 'AWSCC - QCU',
    organizationLogoUrl: organizations[1].logoUrl,
    title: 'Kiro Nexus: An Introduction to Agentic Development',
    subtitle: 'Building and Deploying Web Application with Next.js and Vercel using Kiro',
    description:
      'As software development evolves, workflows are shifting toward agentic development, where tools assist in planning and executing tasks efficiently.',
    eventDate: '2026-04-25',
    startTime: '12:00 PM',
    endTime: '3:30 PM',
    venue: 'University Auditorium',
    status: 'COMPLETED',
    maxParticipants: 300,
    registeredCount: 4,
    attendanceCount: 4,
    bannerUrl: '/event-banner.svg',
    membersOnly: false,
  },
  {
    id: 'kiro-ai',
    organizationId: 'css',
    organizationName: 'Creative Student Society',
    organizationAbbreviation: 'CSS',
    organizationLogoUrl: organizations[4].logoUrl,
    title: 'Kiro Nexus: AI Generation',
    subtitle: 'Kiro Demonstration',
    description:
      'A focused demonstration of AI-assisted workflows for student builders and organization teams.',
    eventDate: '2026-05-01',
    startTime: '10:30 AM',
    endTime: '11:30 AM',
    venue: 'University Auditorium',
    status: 'UPCOMING',
    maxParticipants: 50,
    registeredCount: 1,
    attendanceCount: 1,
    bannerUrl: '/event-banner.svg',
    membersOnly: false,
  },
]

export const activities: Activity[] = [
  { id: 'a1', message: 'User logged in user', timeAgo: 'Just now' },
  { id: 'a2', message: 'User logged in user', timeAgo: '2m ago' },
  { id: 'a3', message: 'User logged in user', timeAgo: '22h ago' },
  {
    id: 'a4',
    message: "Changed Carlos Mendoza's status from active to terminated in QCU - League of Excellent Student...",
    timeAgo: '17d ago',
  },
]

export const attendanceRankings: AttendanceRanking[] = organizations.map((organization, index) => {
  const relatedEvents = events.filter((event) => event.organizationId === organization.id)
  const attendees = relatedEvents.reduce((sum, event) => sum + event.attendanceCount, 0)
  const capacity = relatedEvents.reduce((sum, event) => sum + event.registeredCount, 0)
  const attendanceRate = capacity === 0 ? 0 : Math.round((attendees / capacity) * 100)

  return {
    organization,
    rank: index + 1,
    attendanceRate,
    totalEvents: relatedEvents.length,
    uniqueAttendees: attendees,
    averagePerEvent: relatedEvents.length === 0 ? 0 : Math.round(attendees / relatedEvents.length),
  }
})
