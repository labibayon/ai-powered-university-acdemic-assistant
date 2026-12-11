import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  FileText,
  ListChecks,
  MessageSquare,
  Plus,
  Trash2,
  ExternalLink,
  Eye,
} from 'lucide-react';
import { DocumentReaderModal } from './DocumentReaderModal';
import type {
  AcademicDocument,
  AcademicEvent,
  Course,
  McqDeck,
  LectureSummary,
  UserRole,
  WorkspaceTab,
} from '../types';
import { COPY } from '../i18n';
import type { UILanguage } from '../types';

interface OverviewPanelProps {
  uiLang: UILanguage;
  userRole: UserRole;
  authToken: string;
  course: Course;
  documents: AcademicDocument[];
  summaries: LectureSummary[];
  mcqDecks: McqDeck[];
  events: AcademicEvent[];
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenUpload: () => void;
  onOpenSchedule: () => void;
  onDeleteDocument: (docId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onQuickSummarize: (docId: string) => void;
  onQuickMcq: (docId: string) => void;
  onQuickQa: (docId: string) => void;
}

export function formatCountdown(isoDate: string, uiLang: UILanguage): string {
  const diffMs = new Date(isoDate).getTime() - Date.now();
  if (diffMs <= 0) return uiLang === 'bn' ? 'চলমান / সম্পন্ন' : 'Starting now';
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (uiLang === 'bn') {
    if (days > 0) return `${days} দিন ${hours} ঘণ্টা বাকি`;
    if (hours > 0) return `${hours} ঘণ্টা ${mins} মিনিট বাকি`;
    return `${mins} মিনিট বাকি`;
  }
  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${mins}m`;
  return `In ${mins}m`;
}

export function OverviewPanel({
  uiLang,
  userRole,
  authToken,
  course,
  documents,
  summaries,
  mcqDecks,
  events,
  onNavigate,
  onOpenUpload,
  onOpenSchedule,
  onDeleteDocument,
  onDeleteEvent,
  onQuickSummarize,
  onQuickMcq,
  onQuickQa,
}: OverviewPanelProps) {
  const t = COPY[uiLang];
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [readingDoc, setReadingDoc] = useState<AcademicDocument | null>(null);

  const openDocument = async (doc: AcademicDocument) => {
    const res = await fetch(`/api/documents/${doc.id}/raw`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/academic_hero_library_1796967343472.jpg"
            alt="University seminar library desk with textbooks and lecture notes"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-60"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/45" />

        <div className="relative z-10 max-w-3xl px-6 py-8 sm:px-10 sm:py-10">
          <p className="text-xs font-medium tracking-wide text-sky-300">
            {course.code} · {course.semester} · {t.heroEyebrow}
          </p>
          <h1 className="mt-2.5 text-2xl font-semibold leading-tight text-white sm:text-3xl">
            {t.heroTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            {t.heroSubtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('qa')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              {t.launchQa}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('summarizer')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              <FileText className="h-4 w-4" />
              {t.launchSummarizer}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mcq')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              <ListChecks className="h-4 w-4" />
              {userRole === 'faculty' ? t.launchMcq : t.attendQuizAction}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-4 w-4" />
              {t.launchChat}
            </button>
          </div>
        </div>
      </section>

      {/* Course Metrics Strip (Single-Elevation Hairline Grid) */}
      <section className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">{t.statsDocs}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {documents.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">{t.statsSummaries}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summaries.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">{t.statsMcqs}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {mcqDecks.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">{t.statsFaculty}</p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-900">
            {course.facultyName}
          </p>
          <p className="truncate text-xs text-slate-500">{course.department}</p>
          {course.facultyContact && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-blue-700 tabular-nums">
              {course.facultyContact}
            </p>
          )}
        </div>
      </section>

      {/* Upcoming Classes & Quizzes Schedule */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{t.upcomingHeading}</h2>
              <p className="text-xs text-slate-500">
                {course.code} · {uiLang === 'bn' ? course.titleBn : course.title}
              </p>
            </div>
          </div>
          {userRole === 'faculty' && (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.scheduleBtn}
            </button>
          )}
        </div>

        {sortedEvents.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500">{t.upcomingEmpty}</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {sortedEvents.map((evt) => {
              const kindLabel =
                evt.kind === 'quiz'
                  ? t.eventKindQuiz
                  : evt.kind === 'class'
                    ? t.eventKindClass
                    : t.eventKindAssignment;

              return (
                <div
                  key={evt.id}
                  className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold uppercase ${
                          evt.kind === 'quiz'
                            ? 'text-amber-700'
                            : evt.kind === 'class'
                              ? 'text-blue-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {kindLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-medium text-slate-700 tabular-nums">
                        {formatCountdown(evt.startsAt, uiLang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(evt.startsAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.locationOrLink}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{evt.title}</h3>
                    {evt.syllabusNote && (
                      <p className="text-xs text-slate-600">{evt.syllabusNote}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {evt.kind === 'quiz' && (userRole === 'faculty' || mcqDecks.length > 0) && (
                      <button
                        type="button"
                        onClick={() =>
                          userRole === 'faculty' && documents.length > 0
                            ? onQuickMcq(documents[0].id)
                            : onNavigate('mcq')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-50 whitespace-nowrap shrink-0"
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        {userRole === 'faculty' ? t.prepareMcqAction : t.attendQuizAction}
                      </button>
                    )}
                    {userRole === 'faculty' && (
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(evt.id)}
                        aria-label={`Remove ${evt.title}`}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Course Materials Library */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t.materialsHeading}</h2>
            <p className="text-xs text-slate-500">
              {course.code} · {uiLang === 'bn' ? course.titleBn : course.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.uploadMaterial}
          </button>
        </div>

        {documents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600">{t.noMaterials}</p>
            <button
              type="button"
              onClick={onOpenUpload}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              {t.uploadMaterial}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-4 px-6 py-4 transition-colors hover:bg-slate-50/70 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium uppercase text-blue-700">
                      {doc.kind === 'pdf' ? 'PDF' : 'NOTES'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatBytes(doc.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {doc.uploadedBy}
                      {doc.uploadedRole === 'faculty' && (
                        <span className="ml-1.5 font-medium text-blue-700">
                          ({t.facultyMaterialTag})
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="truncate text-base font-semibold text-slate-900">
                    {doc.title}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {doc.previewText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setReadingDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t.readMaterial}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickQa(doc.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 whitespace-nowrap shrink-0"
                  >
                    {t.launchQa}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickSummarize(doc.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 whitespace-nowrap shrink-0"
                  >
                    {t.navSummarizer}
                  </button>
                  {userRole === 'faculty' && (
                    <button
                      type="button"
                      onClick={() => onQuickMcq(doc.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 whitespace-nowrap shrink-0"
                    >
                      {t.navMcq}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void openDocument(doc)}
                    aria-label={`${t.downloadFile} ${doc.title}`}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:text-slate-900"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  {userRole === 'faculty' && (
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      aria-label={`${t.deleteConfirm} ${doc.title}`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {readingDoc && (
        <DocumentReaderModal
          uiLang={uiLang}
          authToken={authToken}
          document={readingDoc}
          onClose={() => setReadingDoc(null)}
        />
      )}
    </div>
  );
}
