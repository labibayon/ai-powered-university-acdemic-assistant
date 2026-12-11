import type { UILanguage } from './types';

interface CopyDictionary {
  brand: string;
  navOverview: string;
  navQa: string;
  navSummarizer: string;
  navMcq: string;
  navChat: string;
  uploadMaterial: string;
  courseLabel: string;
  interfaceLang: string;
  activePersona: string;
  studentRole: string;
  facultyRole: string;
  coursesHeading: string;
  addCourse: string;
  materialsHeading: string;
  noMaterials: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  launchQa: string;
  launchSummarizer: string;
  launchMcq: string;
  launchChat: string;
  statsDocs: string;
  statsSummaries: string;
  statsMcqs: string;
  statsFaculty: string;
  outputLanguageLabel: string;
  langEn: string;
  langBn: string;
  langBilingual: string;
  qaHeading: string;
  qaSubheading: string;
  qaSelectDocs: string;
  qaPlaceholder: string;
  qaAskButton: string;
  qaThinking: string;
  qaCitations: string;
  qaFollowUps: string;
  qaEmptyTitle: string;
  qaEmptyBody: string;
  summarizerHeading: string;
  summarizerSubheading: string;
  sourceModeDoc: string;
  sourceModePaste: string;
  pasteNotesPlaceholder: string;
  summaryDepthLabel: string;
  depthConcise: string;
  depthDetailed: string;
  depthExam: string;
  generateSummaryBtn: string;
  summarizingBtn: string;
  savedSummariesHeading: string;
  overviewTitle: string;
  keyConceptsTitle: string;
  formulasTitle: string;
  examTakeawaysTitle: string;
  mcqHeading: string;
  mcqSubheading: string;
  questionCountLabel: string;
  difficultyLabel: string;
  diffFoundation: string;
  diffIntermediate: string;
  diffAdvanced: string;
  topicFocusLabel: string;
  topicFocusPlaceholder: string;
  generateMcqBtn: string;
  generatingMcqBtn: string;
  savedDecksHeading: string;
  submitQuizBtn: string;
  resetQuizBtn: string;
  scoreLabel: string;
  correctLabel: string;
  incorrectLabel: string;
  explanationLabel: string;
  chatHeading: string;
  chatSubheading: string;
  chatPlaceholderStudent: string;
  chatPlaceholderFaculty: string;
  sendMessageBtn: string;
  markAnnouncement: string;
  aiDraftReplyBtn: string;
  pinMessage: string;
  unpinMessage: string;
  endorseMessage: string;
  endorsedTag: string;
  announcementTag: string;
  pinnedTag: string;
  shareToChat: string;
  uploadModalTitle: string;
  uploadDocTitle: string;
  uploadFilePick: string;
  uploadOrPaste: string;
  uploadSubmit: string;
  cancel: string;
  newCourseTitle: string;
  courseCodeLabel: string;
  courseNameLabel: string;
  courseNameBnLabel: string;
  facultyNameLabel: string;
  departmentLabel: string;
  createCourseBtn: string;
  deleteConfirm: string;
  shareSuccess: string;
  notificationsBtn: string;
  upcomingHeading: string;
  upcomingEmpty: string;
  scheduleBtn: string;
  eventKindQuiz: string;
  eventKindClass: string;
  eventKindAssignment: string;
  eventTitleLabel: string;
  eventTimeLabel: string;
  eventLocationLabel: string;
  eventSyllabusLabel: string;
  markAllRead: string;
  enableBrowserAlerts: string;
  alertsEnabledLabel: string;
  prepareMcqAction: string;
  noNotifications: string;
  signOut: string;
  authPortalSubtitle: string;
  authLoginTab: string;
  authRegisterTab: string;
  authStudentPortal: string;
  authFacultyPortal: string;
  authEmailLabel: string;
  authPasswordLabel: string;
  authFullNameLabel: string;
  authAcademicIdLabelStudent: string;
  authAcademicIdLabelFaculty: string;
  authDeptLabel: string;
  authFacultyCodeLabel: string;
  authFacultySetupTitle: string;
  authFacultySetupHint: string;
  authNewFacultyCodeLabel: string;
  authSubmitLogin: string;
  authSubmitRegister: string;
  authSubmitClaimFaculty: string;
  contactNumberLabel: string;
  editProfileBtn: string;
  profileModalTitle: string;
  saveProfileBtn: string;
  profileSavedMsg: string;
  myCoursesHeading: string;
  assignCoursesHint: string;
  addCourseToProfileTitle: string;
  addCourseToProfileBtn: string;
  mcqTabStudio: string;
  mcqTabSubmissionsFaculty: string;
  mcqTabSubmissionsStudent: string;
  mcqModeAi: string;
  mcqModeManual: string;
  manualQuizTitleLabel: string;
  manualAddQuestionBtn: string;
  manualSaveQuizBtn: string;
  manualQuestionLabel: string;
  manualOptionsLabel: string;
  manualCorrectAnswerLabel: string;
  manualExplanationLabel: string;
  submissionsEmpty: string;
  refreshSubmissionsBtn: string;
  studentPickLabel: string;
  correctAnswerLabel: string;
  facultyRemarkLabel: string;
  facultyRemarkPlaceholder: string;
  saveReviewBtn: string;
  reviewedStatusLabel: string;
  pendingReviewLabel: string;
  submissionSavedNotice: string;
  readMaterial: string;
  downloadFile: string;
  loadingDocument: string;
  noQuizzesForStudent: string;
  facultyMaterialTag: string;
  attendQuizAction: string;
}

export const COPY: Record<UILanguage, CopyDictionary> = {
  en: {
    brand: 'VidyaDesk',
    navOverview: 'Overview',
    navQa: 'PDF Q&A',
    navSummarizer: 'Summarizer',
    navMcq: 'MCQ Studio',
    navChat: 'Faculty Chat',
    uploadMaterial: 'Upload Material',
    courseLabel: 'Active Course',
    interfaceLang: 'UI Language',
    activePersona: 'Workspace Role',
    studentRole: 'Student',
    facultyRole: 'Faculty',
    coursesHeading: 'Courses',
    addCourse: 'New Course',
    materialsHeading: 'Course Materials',
    noMaterials: 'No PDFs or lecture notes uploaded yet.',
    heroEyebrow: 'Bilingual University Academic Studio',
    heroTitle: 'Study smarter from your lecture PDFs in Bangla and English.',
    heroSubtitle:
      'Summarize dense lecture notes, generate exam-ready MCQs, ask grounded questions directly from uploaded PDFs, and collaborate live with course faculty.',
    launchQa: 'Ask PDFs',
    launchSummarizer: 'Summarize Notes',
    launchMcq: 'Build MCQ Quiz',
    launchChat: 'Open Faculty Chat',
    statsDocs: 'Uploaded Materials',
    statsSummaries: 'Saved Summaries',
    statsMcqs: 'MCQ Decks',
    statsFaculty: 'Course Instructor',
    outputLanguageLabel: 'AI Response Language',
    langEn: 'English',
    langBn: 'বাংলা',
    langBilingual: 'Bilingual (EN + BN)',
    qaHeading: 'Uploaded PDF Question & Answer',
    qaSubheading: 'Select one or more course PDFs or lecture notes and ask questions with source citations.',
    qaSelectDocs: 'Grounding Sources',
    qaPlaceholder: 'Ask a question in English or বাংলা about your selected PDFs...',
    qaAskButton: 'Ask Document',
    qaThinking: 'Reading uploaded sources...',
    qaCitations: 'Source References',
    qaFollowUps: 'Suggested Follow-up Questions',
    qaEmptyTitle: 'Ask anything grounded in your course files',
    qaEmptyBody: 'Select at least one PDF or lecture note above, then ask for definitions, derivations, Bangla translations, or exam clarifications.',
    summarizerHeading: 'Lecture Note Summarizer',
    summarizerSubheading: 'Transform raw lecture slides, PDFs, or handwritten transcripts into structured study briefs.',
    sourceModeDoc: 'From Course File',
    sourceModePaste: 'Paste Lecture Notes',
    pasteNotesPlaceholder: 'Paste lecture notes in English or বাংলা here...',
    summaryDepthLabel: 'Summary Depth',
    depthConcise: 'Concise Brief',
    depthDetailed: 'Comprehensive',
    depthExam: 'Exam Focus',
    generateSummaryBtn: 'Generate Summary',
    summarizingBtn: 'Synthesizing notes...',
    savedSummariesHeading: 'Saved Course Summaries',
    overviewTitle: 'Executive Overview',
    keyConceptsTitle: 'Key Concepts & Definitions',
    formulasTitle: 'Core Formulas, Facts & Theorems',
    examTakeawaysTitle: 'Exam Preparation Takeaways',
    mcqHeading: 'MCQ Quiz Generator',
    mcqSubheading: 'Generate multiple-choice practice tests from any lecture note or PDF with detailed explanations.',
    questionCountLabel: 'Questions',
    difficultyLabel: 'Difficulty',
    diffFoundation: 'Foundation',
    diffIntermediate: 'Intermediate',
    diffAdvanced: 'Advanced',
    topicFocusLabel: 'Topic Focus (Optional)',
    topicFocusPlaceholder: 'e.g. Backpropagation, Laplace Transform, বা রবীন্দ্রনাথের ছোটগল্প',
    generateMcqBtn: 'Generate MCQs',
    generatingMcqBtn: 'Crafting questions...',
    savedDecksHeading: 'Saved MCQ Decks',
    submitQuizBtn: 'Check Answers',
    resetQuizBtn: 'Retake Quiz',
    scoreLabel: 'Quiz Score',
    correctLabel: 'Correct',
    incorrectLabel: 'Needs Review',
    explanationLabel: 'Explanation',
    chatHeading: 'Faculty & Student Seminar Chat',
    chatSubheading: 'Real-time academic discussion, office hours Q&A, pinned clarifications, and shared study packs.',
    chatPlaceholderStudent: 'Ask your instructor or classmates a question (English or বাংলা)...',
    chatPlaceholderFaculty: 'Post an explanation, announcement, or office-hours reply...',
    sendMessageBtn: 'Send',
    markAnnouncement: 'Post as Announcement',
    aiDraftReplyBtn: 'Draft AI Reply from Course PDFs',
    pinMessage: 'Pin',
    unpinMessage: 'Unpin',
    endorseMessage: 'Endorse Answer',
    endorsedTag: 'Faculty Endorsed',
    announcementTag: 'Announcement',
    pinnedTag: 'Pinned',
    shareToChat: 'Share to Faculty Chat',
    uploadModalTitle: 'Add Course Material',
    uploadDocTitle: 'Material Title',
    uploadFilePick: 'Choose PDF, TXT, or Markdown file (up to 15 MB)',
    uploadOrPaste: 'Or paste lecture text directly',
    uploadSubmit: 'Save to Course Library',
    cancel: 'Cancel',
    newCourseTitle: 'Create Course Workspace',
    courseCodeLabel: 'Course Code',
    courseNameLabel: 'Course Title (English)',
    courseNameBnLabel: 'Course Title (বাংলা - Optional)',
    facultyNameLabel: 'Faculty Instructor',
    departmentLabel: 'Department',
    createCourseBtn: 'Create Course',
    deleteConfirm: 'Remove',
    shareSuccess: 'Shared to Faculty Chat',
    notificationsBtn: 'Alerts',
    upcomingHeading: 'Upcoming Classes & Quizzes',
    upcomingEmpty: 'No upcoming classes or quizzes scheduled for this course.',
    scheduleBtn: 'Schedule Class / Quiz',
    eventKindQuiz: 'Quiz',
    eventKindClass: 'Class',
    eventKindAssignment: 'Assignment',
    eventTitleLabel: 'Title',
    eventTimeLabel: 'Date & Time',
    eventLocationLabel: 'Room or Meeting Link',
    eventSyllabusLabel: 'Topics / Preparation Note',
    markAllRead: 'Mark all read',
    enableBrowserAlerts: 'Enable Desktop Alerts',
    alertsEnabledLabel: 'Desktop Alerts On',
    prepareMcqAction: 'Practice MCQs',
    noNotifications: 'All caught up — no upcoming alerts.',
    signOut: 'Sign Out',
    authPortalSubtitle: 'Role-verified university sign-in. Student and Faculty accounts are strictly isolated.',
    authLoginTab: 'Sign In',
    authRegisterTab: 'Create Account',
    authStudentPortal: 'Student Portal',
    authFacultyPortal: 'Faculty Portal',
    authEmailLabel: 'University Email',
    authPasswordLabel: 'Password (min 8 chars)',
    authFullNameLabel: 'Full Name',
    authAcademicIdLabelStudent: 'Student ID',
    authAcademicIdLabelFaculty: 'Faculty ID',
    authDeptLabel: 'Department',
    authFacultyCodeLabel: 'Department Faculty Access Code',
    authFacultySetupTitle: 'First-Time Faculty Setup',
    authFacultySetupHint: 'Create the first Faculty account and set a department Faculty Access Code so students cannot register as faculty.',
    authNewFacultyCodeLabel: 'Set Department Faculty Access Code',
    authSubmitLogin: 'Sign In',
    authSubmitRegister: 'Create Account',
    authSubmitClaimFaculty: 'Activate Faculty Account',
    contactNumberLabel: 'Contact Number',
    editProfileBtn: 'Profile & Courses',
    profileModalTitle: 'Academic Profile & Courses',
    saveProfileBtn: 'Save Profile',
    profileSavedMsg: 'Profile updated.',
    myCoursesHeading: 'Teaching Courses',
    assignCoursesHint: 'Select existing courses you teach or add a new course directly to your faculty profile.',
    addCourseToProfileTitle: 'Add New Course to Profile',
    addCourseToProfileBtn: 'Add Course',
    mcqTabStudio: 'Quiz Studio',
    mcqTabSubmissionsFaculty: 'Student Submissions',
    mcqTabSubmissionsStudent: 'My Submissions',
    mcqModeAi: 'AI Generator',
    mcqModeManual: 'Create Manual Quiz',
    manualQuizTitleLabel: 'Quiz Title',
    manualAddQuestionBtn: 'Add Question',
    manualSaveQuizBtn: 'Save MCQ Quiz',
    manualQuestionLabel: 'Question',
    manualOptionsLabel: 'Answer Options',
    manualCorrectAnswerLabel: 'Correct Option',
    manualExplanationLabel: 'Answer Explanation',
    submissionsEmpty: 'No quiz submissions recorded for this course yet.',
    refreshSubmissionsBtn: 'Refresh',
    studentPickLabel: 'Student Selected',
    correctAnswerLabel: 'Correct Answer',
    facultyRemarkLabel: 'Faculty Feedback / Remark',
    facultyRemarkPlaceholder: 'Write guidance or feedback on the student answers...',
    saveReviewBtn: 'Save Feedback',
    reviewedStatusLabel: 'Checked by Faculty',
    pendingReviewLabel: 'Pending Review',
    submissionSavedNotice: 'Quiz submitted and recorded for faculty review.',
    readMaterial: 'Read',
    downloadFile: 'Download',
    loadingDocument: 'Loading document...',
    noQuizzesForStudent: 'No quizzes published for this course yet. Your course instructor will publish MCQ quizzes here.',
    facultyMaterialTag: 'Faculty Material',
    attendQuizAction: 'Attend Quiz',
  },
  bn: {
    brand: 'VidyaDesk',
    navOverview: 'সারসংক্ষেপ',
    navQa: 'পিডিএফ প্রশ্নোত্তর',
    navSummarizer: 'নোট সারাংশ',
    navMcq: 'এমসিকিউ স্টুডিও',
    navChat: 'শিক্ষক-ছাত্র চ্যাট',
    uploadMaterial: 'নোট / পিডিএফ আপলোড',
    courseLabel: 'নির্বাচিত কোর্স',
    interfaceLang: 'অ্যাপের ভাষা',
    activePersona: 'ভূমিকা নির্বাচন',
    studentRole: 'শিক্ষার্থী',
    facultyRole: 'শিক্ষক',
    coursesHeading: 'কোর্সসমূহ',
    addCourse: 'নতুন কোর্স',
    materialsHeading: 'কোর্স উপকরণ',
    noMaterials: 'এখনো কোনো পিডিএফ বা লেকচার নোট আপলোড করা হয়নি।',
    heroEyebrow: 'দ্বিভাষিক বিশ্ববিদ্যালয় একাডেমিক স্টুডিও',
    heroTitle: 'বাংলা ও ইংরেজিতে লেকচার পিডিএফ থেকে স্মার্টভাবে পড়াশোনা করুন।',
    heroSubtitle:
      'লেকচার নোট সংক্ষেপ করুন, পরীক্ষার উপযোগী এমসিকিউ তৈরি করুন, আপলোড করা পিডিএফ থেকে সরাসরি প্রশ্নোত্তর পান এবং কোর্স শিক্ষকের সাথে লাইভ চ্যাট করুন।',
    launchQa: 'পিডিএফে প্রশ্ন করুন',
    launchSummarizer: 'নোট সারাংশ তৈরি',
    launchMcq: 'এমসিকিউ কুইজ তৈরি',
    launchChat: 'শিক্ষক চ্যাট খুলুন',
    statsDocs: 'আপলোডকৃত উপকরণ',
    statsSummaries: 'সংরক্ষিত সারাংশ',
    statsMcqs: 'এমসিকিউ সেট',
    statsFaculty: 'কোর্স শিক্ষক',
    outputLanguageLabel: 'AI উত্তরের ভাষা',
    langEn: 'English',
    langBn: 'বাংলা',
    langBilingual: 'দ্বিভাষিক (EN + BN)',
    qaHeading: 'আপলোডকৃত পিডিএফ প্রশ্ন ও উত্তর',
    qaSubheading: 'কোর্সের এক বা একাধিক পিডিএফ অথবা লেকচার নোট নির্বাচন করে উৎসসহ উত্তর জানুন।',
    qaSelectDocs: 'তথ্যসূত্র নির্বাচন',
    qaPlaceholder: 'নির্বাচিত পিডিএফ সম্পর্কে বাংলা বা ইংরেজিতে প্রশ্ন লিখুন...',
    qaAskButton: 'প্রশ্ন করুন',
    qaThinking: 'আপলোড করা ফাইল বিশ্লেষণ করা হচ্ছে...',
    qaCitations: 'উৎস ও রেফারেন্স',
    qaFollowUps: 'প্রাসঙ্গিক পরবর্তী প্রশ্ন',
    qaEmptyTitle: 'আপনার কোর্স ফাইল থেকে যেকোনো প্রশ্ন করুন',
    qaEmptyBody: 'উপরে অন্তত একটি পিডিএফ বা লেকচার নোট বেছে নিন এবং সংজ্ঞা, ব্যাখ্যা, বাংলা অনুবাদ বা পরীক্ষার প্রস্তুতিমূলক প্রশ্ন করুন।',
    summarizerHeading: 'লেকচার নোট সারসংক্ষেপ',
    summarizerSubheading: 'লেকচার স্লাইড, পিডিএফ বা নোটকে সাজানো স্টাডি ব্রিফ ও পরীক্ষার পয়েন্টে রূপান্তর করুন।',
    sourceModeDoc: 'কোর্স ফাইল থেকে',
    sourceModePaste: 'নোট পেস্ট করুন',
    pasteNotesPlaceholder: 'বাংলা বা ইংরেজিতে লেকচার নোট এখানে পেস্ট করুন...',
    summaryDepthLabel: 'সারসংক্ষেপের ধরন',
    depthConcise: 'সংক্ষিপ্ত ব্রিফ',
    depthDetailed: 'বিস্তারিত',
    depthExam: 'পরীক্ষা-কেন্দ্রিক',
    generateSummaryBtn: 'সারাংশ তৈরি করুন',
    summarizingBtn: 'সারাংশ প্রস্তুত হচ্ছে...',
    savedSummariesHeading: 'সংরক্ষিত কোর্স সারাংশ',
    overviewTitle: 'মূল সারসংক্ষেপ',
    keyConceptsTitle: 'প্রধান ধারণা ও সংজ্ঞা',
    formulasTitle: 'গুরুত্বপূর্ণ সূত্র, তথ্য ও উপপাদ্য',
    examTakeawaysTitle: 'পরীক্ষার জন্য গুরুত্বপূর্ণ দিক',
    mcqHeading: 'এমসিকিউ কুইজ জেনারেটর',
    mcqSubheading: 'যেকোনো লেকচার নোট বা পিডিএফ থেকে ব্যাখ্যাসহ বহুনির্বাচনী অনুশীলন পরীক্ষা তৈরি করুন।',
    questionCountLabel: 'প্রশ্ন সংখ্যা',
    difficultyLabel: 'কঠিনতার স্তর',
    diffFoundation: 'প্রাথমিক',
    diffIntermediate: 'মধ্যম',
    diffAdvanced: 'উন্নত',
    topicFocusLabel: 'নির্দিষ্ট অধ্যায় বা বিষয় (ঐচ্ছিক)',
    topicFocusPlaceholder: 'যেমন: Backpropagation, Laplace Transform, বা রবীন্দ্রনাথের ছোটগল্প',
    generateMcqBtn: 'এমসিকিউ তৈরি করুন',
    generatingMcqBtn: 'প্রশ্ন তৈরি হচ্ছে...',
    savedDecksHeading: 'সংরক্ষিত এমসিকিউ সেট',
    submitQuizBtn: 'উত্তর যাচাই করুন',
    resetQuizBtn: 'পুনরায় দিন',
    scoreLabel: 'প্রাপ্ত নম্বর',
    correctLabel: 'সঠিক',
    incorrectLabel: 'পুনরালোচনা প্রয়োজন',
    explanationLabel: 'ব্যাখ্যা',
    chatHeading: 'শিক্ষক ও শিক্ষার্থী সেমিনার চ্যাট',
    chatSubheading: 'রিয়েল-টাইম একাডেমিক আলোচনা, অফিস আওয়ার প্রশ্নোত্তর, পিন করা উত্তর এবং স্টাডি ম্যাটেরিয়াল শেয়ারিং।',
    chatPlaceholderStudent: 'শিক্ষক বা সহপাঠীদের প্রশ্ন করুন (বাংলা বা ইংরেজিতে)...',
    chatPlaceholderFaculty: 'ব্যাখ্যা, ঘোষণা বা শিক্ষার্থীর প্রশ্নের উত্তর লিখুন...',
    sendMessageBtn: 'পাঠান',
    markAnnouncement: 'ঘোষণা হিসেবে পোস্ট করুন',
    aiDraftReplyBtn: 'কোর্স পিডিএফ থেকে AI খসড়া উত্তর',
    pinMessage: 'পিন করুন',
    unpinMessage: 'আনপিন',
    endorseMessage: 'শিক্ষক অনুমোদন',
    endorsedTag: 'শিক্ষক অনুমোদিত',
    announcementTag: 'ঘোষণা',
    pinnedTag: 'পিন করা',
    shareToChat: 'চ্যাটে শেয়ার করুন',
    uploadModalTitle: 'কোর্স উপকরণ যোগ করুন',
    uploadDocTitle: 'উপকরণের শিরোনাম',
    uploadFilePick: 'PDF, TXT বা Markdown ফাইল বেছে নিন (সর্বোচ্চ ১৫ MB)',
    uploadOrPaste: 'অথবা সরাসরি লেকচার টেক্সট লিখুন/পেস্ট করুন',
    uploadSubmit: 'কোর্স লাইব্রেরিতে সংরক্ষণ করুন',
    cancel: 'বাতিল',
    newCourseTitle: 'নতুন কোর্স তৈরি করুন',
    courseCodeLabel: 'কোর্স কোড',
    courseNameLabel: 'কোর্সের নাম (ইংরেজি)',
    courseNameBnLabel: 'কোর্সের নাম (বাংলা - ঐচ্ছিক)',
    facultyNameLabel: 'কোর্স শিক্ষক',
    departmentLabel: 'বিভাগ',
    createCourseBtn: 'কোর্স তৈরি করুন',
    deleteConfirm: 'মুছুন',
    shareSuccess: 'শিক্ষক চ্যাটে শেয়ার করা হয়েছে',
    notificationsBtn: 'বিজ্ঞপ্তি',
    upcomingHeading: 'আসন্ন ক্লাস ও কুইজ সময়সূচী',
    upcomingEmpty: 'এই কোর্সের জন্য কোনো আসন্ন ক্লাস বা কুইজ নির্ধারিত নেই।',
    scheduleBtn: 'ক্লাস / কুইজ নির্ধারণ করুন',
    eventKindQuiz: 'কুইজ',
    eventKindClass: 'ক্লাস',
    eventKindAssignment: 'অ্যাসাইনমেন্ট',
    eventTitleLabel: 'শিরোনাম',
    eventTimeLabel: 'তারিখ ও সময়',
    eventLocationLabel: 'রুম নম্বর বা অনলাইন লিংক',
    eventSyllabusLabel: 'সিলেবাস / প্রস্তুতি নির্দেশনা',
    markAllRead: 'সব পঠিত হিসেবে চিহ্নিত করুন',
    enableBrowserAlerts: 'ডেস্কটপ নোটিফিকেশন চালু করুন',
    alertsEnabledLabel: 'ডেস্কটপ অ্যালার্ট চালু',
    prepareMcqAction: 'এমসিকিউ অনুশীলন',
    noNotifications: 'কোনো নতুন আসন্ন বিজ্ঞপ্তি নেই।',
    signOut: 'সাইন আউট',
    authPortalSubtitle: 'ভূমিকা-যাচাইকৃত বিশ্ববিদ্যালয় লগইন। শিক্ষার্থী এবং শিক্ষকের অ্যাকাউন্ট সম্পূর্ণ আলাদা।',
    authLoginTab: 'সাইন ইন',
    authRegisterTab: 'অ্যাকাউন্ট তৈরি করুন',
    authStudentPortal: 'শিক্ষার্থী পোর্টাল',
    authFacultyPortal: 'শিক্ষক পোর্টাল',
    authEmailLabel: 'বিশ্ববিদ্যালয় ইমেইল',
    authPasswordLabel: 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)',
    authFullNameLabel: 'পূর্ণ নাম',
    authAcademicIdLabelStudent: 'শিক্ষার্থী আইডি',
    authAcademicIdLabelFaculty: 'শিক্ষক আইডি',
    authDeptLabel: 'বিভাগ',
    authFacultyCodeLabel: 'বিভাগীয় শিক্ষক অ্যাক্সেস কোড',
    authFacultySetupTitle: 'প্রথমবার শিক্ষক অ্যাকাউন্ট সেটআপ',
    authFacultySetupHint: 'প্রথম শিক্ষক অ্যাকাউন্ট তৈরি করুন এবং একটি শিক্ষক অ্যাক্সেস কোড সেট করুন যাতে কোনো শিক্ষার্থী শিক্ষক হিসেবে নিবন্ধন করতে না পারে।',
    authNewFacultyCodeLabel: 'শিক্ষক অ্যাক্সেস কোড নির্ধারণ করুন',
    authSubmitLogin: 'সাইন ইন করুন',
    authSubmitRegister: 'অ্যাকাউন্ট তৈরি করুন',
    authSubmitClaimFaculty: 'শিক্ষক অ্যাকাউন্ট সক্রিয় করুন',
    contactNumberLabel: 'যোগাযোগ নম্বর (মোবাইল)',
    editProfileBtn: 'প্রোফাইল ও কোর্স',
    profileModalTitle: 'একাডেমিক প্রোফাইল ও কোর্সসমূহ',
    saveProfileBtn: 'প্রোফাইল সংরক্ষণ করুন',
    profileSavedMsg: 'প্রোফাইল আপডেট হয়েছে।',
    myCoursesHeading: 'পাঠদানের কোর্সসমূহ',
    assignCoursesHint: 'আপনার পাঠদানের কোর্স নির্বাচন করুন অথবা সরাসরি প্রোফাইলে নতুন কোর্স যোগ করুন।',
    addCourseToProfileTitle: 'প্রোফাইলে নতুন কোর্স যোগ করুন',
    addCourseToProfileBtn: 'কোর্স যোগ করুন',
    mcqTabStudio: 'কুইজ স্টুডিও',
    mcqTabSubmissionsFaculty: 'শিক্ষার্থীদের উত্তরপত্র',
    mcqTabSubmissionsStudent: 'আমার উত্তরসমূহ',
    mcqModeAi: 'AI জেনারেটর',
    mcqModeManual: 'ম্যানুয়াল কুইজ তৈরি',
    manualQuizTitleLabel: 'কুইজের শিরোনাম',
    manualAddQuestionBtn: 'নতুন প্রশ্ন যোগ',
    manualSaveQuizBtn: 'এমসিকিউ কুইজ সংরক্ষণ',
    manualQuestionLabel: 'প্রশ্ন',
    manualOptionsLabel: 'বিকল্প উত্তরসমূহ',
    manualCorrectAnswerLabel: 'সঠিক উত্তর',
    manualExplanationLabel: 'উত্তরের ব্যাখ্যা',
    submissionsEmpty: 'এই কোর্সে এখনো কোনো শিক্ষার্থীর কুইজ উত্তর জমা পড়েনি।',
    refreshSubmissionsBtn: 'রিফ্রেশ',
    studentPickLabel: 'শিক্ষার্থীর উত্তর',
    correctAnswerLabel: 'সঠিক উত্তর',
    facultyRemarkLabel: 'শিক্ষকের মন্তব্য / ফিডব্যাক',
    facultyRemarkPlaceholder: 'শিক্ষার্থীর উত্তর সম্পর্কে মন্তব্য বা পরামর্শ লিখুন...',
    saveReviewBtn: 'মন্তব্য সংরক্ষণ',
    reviewedStatusLabel: 'শিক্ষক যাচাইকৃত',
    pendingReviewLabel: 'পর্যালোচনার অপেক্ষায়',
    submissionSavedNotice: 'আপনার কুইজ উত্তর সফলভাবে সংরক্ষিত হয়েছে।',
    readMaterial: 'পড়ুন',
    downloadFile: 'ডাউনলোড',
    loadingDocument: 'ডকুমেন্ট লোড হচ্ছে...',
    noQuizzesForStudent: 'এই কোর্সের জন্য এখনো কোনো কুইজ প্রকাশ করা হয়নি। কোর্স শিক্ষক কুইজ তৈরি করলে এখানে দেখা যাবে।',
    facultyMaterialTag: 'শিক্ষকের নোট/পিডিএফ',
    attendQuizAction: 'কুইজ দিন',
  },
};
