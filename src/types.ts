export type UILanguage = 'en' | 'bn';
export type OutputLanguage = 'en' | 'bn' | 'bilingual';
export type UserRole = 'student' | 'faculty';
export type WorkspaceTab = 'overview' | 'qa' | 'summarizer' | 'mcq' | 'chat';

export interface Course {
  id: string;
  code: string;
  title: string;
  titleBn: string;
  facultyName: string;
  facultyTitle: string;
  facultyUserId?: string;
  facultyContact?: string;
  department: string;
  semester: string;
  description: string;
}

export interface AcademicDocument {
  id: string;
  courseId: string;
  title: string;
  fileName: string;
  kind: 'pdf' | 'notes';
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedRole: UserRole;
  createdAt: string;
  previewText: string;
  pageCountHint?: number;
}

export interface KeyConcept {
  term: string;
  explanation: string;
}

export interface LectureSummary {
  id: string;
  courseId: string;
  sourceTitle: string;
  language: OutputLanguage;
  depth: 'concise' | 'detailed' | 'exam-prep';
  title: string;
  overview: string;
  keyConcepts: KeyConcept[];
  formulasOrFacts: string[];
  examTakeaways: string[];
  createdAt: string;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

export interface McqDeck {
  id: string;
  courseId: string;
  sourceTitle: string;
  language: OutputLanguage;
  difficulty: 'foundation' | 'intermediate' | 'advanced';
  title: string;
  questions: McqQuestion[];
  createdAt: string;
}

export interface McqSubmission {
  id: string;
  deckId: string;
  deckTitle: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentAcademicId: string;
  studentRole: UserRole;
  answers: Record<string, number>;
  score: number;
  total: number;
  submittedAt: string;
  facultyRemark?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface QaCitation {
  sourceTitle: string;
  sectionOrPage: string;
  excerpt: string;
}

export interface QaAnswer {
  answer: string;
  citations: QaCitation[];
  confidenceNote: string;
  followUpQuestions: string[];
}

export interface QaTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: QaAnswer;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  courseId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
  isAnnouncement?: boolean;
  pinned?: boolean;
  endorsedByFaculty?: boolean;
  replyToId?: string;
  replyToPreview?: string;
  attachmentTitle?: string;
  attachmentType?: 'document' | 'summary' | 'mcq';
  attachmentId?: string;
}

export type AcademicEventKind = 'quiz' | 'class' | 'assignment';

export interface AcademicEvent {
  id: string;
  courseId: string;
  kind: AcademicEventKind;
  title: string;
  startsAt: string;
  locationOrLink: string;
  syllabusNote: string;
  createdBy: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  academicId: string;
  department: string;
  contactNumber?: string;
  teachingCourseIds?: string[];
}

export interface AuthStatus {
  hasFacultyAccount: boolean;
  envFacultyCodeConfigured: boolean;
}

export interface CourseWorkspaceData {
  courses: Course[];
  documents: AcademicDocument[];
  summaries: LectureSummary[];
  mcqDecks: McqDeck[];
  mcqSubmissions: McqSubmission[];
  events: AcademicEvent[];
}
