import { useState, useEffect } from 'react';
import {
  Bell,
  BookOpen,
  FileText,
  ListChecks,
  LogOut,
  MessageSquare,
  Plus,
  Upload,
  User,
  Menu,
  X,
  Check,
} from 'lucide-react';
import type {
  AcademicDocument,
  AcademicEvent,
  AuthUser,
  Course,
  CourseWorkspaceData,
  LectureSummary,
  McqDeck,
  McqSubmission,
  UILanguage,
  WorkspaceTab,
} from './types';
import { COPY } from './i18n';
import { AuthPortal } from './components/AuthPortal';
import { OverviewPanel, formatCountdown } from './components/OverviewPanel';
import { PdfQaPanel } from './components/PdfQaPanel';
import { SummarizerPanel } from './components/SummarizerPanel';
import { McqStudioPanel } from './components/McqStudioPanel';
import { FacultyChatPanel } from './components/FacultyChatPanel';
import { UploadMaterialModal } from './components/UploadMaterialModal';
import { NewCourseModal } from './components/NewCourseModal';
import { ScheduleEventModal } from './components/ScheduleEventModal';
import { ProfileModal } from './components/ProfileModal';

export default function App() {
  const [uiLang, setUiLang] = useState<UILanguage>(() => {
    const saved = localStorage.getItem('vidyadesk_ui_lang');
    return saved === 'bn' ? 'bn' : 'en';
  });

  // Session token held strictly in React state memory (never localStorage/sessionStorage)
  const [authSession, setAuthSession] = useState<{ token: string; user: AuthUser } | null>(null);

  const [readEventIds, setReadEventIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('vidyadesk_read_events');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [workspace, setWorkspace] = useState<CourseWorkspaceData>({
    courses: [],
    documents: [],
    summaries: [],
    mcqDecks: [],
    mcqSubmissions: [],
    events: [],
  });
  const [activeCourseId, setActiveCourseId] = useState<string>('');
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [quickDocId, setQuickDocId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showNewCourseModal, setShowNewCourseModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAlertsDrawer, setShowAlertsDrawer] = useState(false);
  const [liveToast, setLiveToast] = useState<AcademicEvent | null>(null);
  const [browserAlertPerm, setBrowserAlertPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const t = COPY[uiLang];

  useEffect(() => {
    localStorage.setItem('vidyadesk_ui_lang', uiLang);
  }, [uiLang]);

  useEffect(() => {
    localStorage.setItem('vidyadesk_read_events', JSON.stringify(readEventIds));
  }, [readEventIds]);

  useEffect(() => {
    if (!authSession) return;
    let cancelled = false;
    setLoadingWorkspace(true);

    fetch('/api/workspace', {
      headers: { Authorization: `Bearer ${authSession.token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          setAuthSession(null);
          throw new Error('Session expired');
        }
        return res.json();
      })
      .then((data: CourseWorkspaceData) => {
        if (cancelled) return;
        setWorkspace({
          ...data,
          mcqSubmissions: Array.isArray(data.mcqSubmissions) ? data.mcqSubmissions : [],
          events: Array.isArray(data.events) ? data.events : [],
        });
        if (data.courses.length > 0) {
          setActiveCourseId((prev) => prev || data.courses[0].id);
        }
        setLoadingWorkspace(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingWorkspace(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authSession]);

  // Subscribe to live upcoming quiz/class alerts via signed ticket SSE
  useEffect(() => {
    if (!authSession) return;
    let cancelled = false;
    let es: EventSource | null = null;

    fetch('/api/auth/ticket', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authSession.token}` },
    })
      .then((res) => res.json())
      .then(({ ticket }) => {
        if (cancelled || !ticket) return;
        es = new EventSource(`/api/events/stream?ticket=${encodeURIComponent(ticket)}`);

        es.addEventListener('event_created', (event) => {
          try {
            const created = JSON.parse(event.data) as AcademicEvent;
            setWorkspace((prev) => ({
              ...prev,
              events: prev.events.some((e) => e.id === created.id)
                ? prev.events
                : [...prev.events, created],
            }));
            setLiveToast(created);
            setTimeout(() => setLiveToast((curr) => (curr?.id === created.id ? null : curr)), 7000);

            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              new Notification(`VidyaDesk: ${created.title}`, {
                body: `${created.locationOrLink} · ${new Date(created.startsAt).toLocaleString()}`,
              });
            }
          } catch {
            // ignore malformed event
          }
        });

        es.addEventListener('event_deleted', (event) => {
          try {
            const { id } = JSON.parse(event.data) as { id: string };
            setWorkspace((prev) => ({
              ...prev,
              events: prev.events.filter((e) => e.id !== id),
            }));
          } catch {
            // ignore
          }
        });
      })
      .catch(() => {
        // optional SSE
      });

    return () => {
      cancelled = true;
      es?.close();
    };
  }, [authSession]);

  if (!authSession) {
    return (
      <AuthPortal
        uiLang={uiLang}
        onChangeLang={setUiLang}
        onAuthenticated={(payload) => {
          setActiveTab('overview');
          setAuthSession(payload);
        }}
      />
    );
  }

  const { token: authToken, user: currentUser } = authSession;
  const userRole = currentUser.role;

  const activeCourse: Course | undefined =
    workspace.courses.find((c) => c.id === activeCourseId) ?? workspace.courses[0];

  const courseDocuments = workspace.documents.filter((d) => d.courseId === activeCourse?.id);
  const courseSummaries = workspace.summaries.filter((s) => s.courseId === activeCourse?.id);
  const courseMcqs = workspace.mcqDecks.filter((m) => m.courseId === activeCourse?.id);
  const courseMcqSubmissions = workspace.mcqSubmissions.filter((s) => s.courseId === activeCourse?.id);
  const courseEvents = workspace.events.filter((e) => e.courseId === activeCourse?.id);

  const upcomingEvents = [...workspace.events]
    .filter((e) => new Date(e.startsAt).getTime() > Date.now() - 1000 * 60 * 30)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const unreadEvents = upcomingEvents.filter((e) => !readEventIds.includes(e.id));

  const avatarSrc =
    userRole === 'faculty'
      ? '/src/assets/images/faculty_portrait_1796967342928.jpg'
      : '/src/assets/images/student_portrait_1796967343637.jpg';

  const handleUploaded = (doc: AcademicDocument) => {
    setWorkspace((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
    }));
  };

  const handleDeleteDocument = async (docId: string) => {
    const res = await fetch(`/api/documents/${docId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setWorkspace((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== docId),
      }));
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    const res = await fetch(`/api/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setWorkspace((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
    }
  };

  const handleCourseCreated = (course: Course) => {
    setWorkspace((prev) => ({
      ...prev,
      courses: [...prev.courses, course],
    }));
    setActiveCourseId(course.id);
  };

  const handleShareToChat = async (payload: {
    title: string;
    type: 'summary' | 'mcq';
    id: string;
    text: string;
  }) => {
    if (!activeCourse) return;
    await fetch(`/api/chat/${activeCourse.id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        text: payload.text,
        attachmentType: payload.type,
        attachmentId: payload.id,
        attachmentTitle: payload.title,
      }),
    });
  };

  const requestDesktopAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setBrowserAlertPerm(result);
  };

  const markAllRead = () => {
    setReadEventIds(upcomingEvents.map((e) => e.id));
  };

  const handleSignOut = () => {
    setAuthSession(null);
    setWorkspace({
      courses: [],
      documents: [],
      summaries: [],
      mcqDecks: [],
      mcqSubmissions: [],
      events: [],
    });
    setShowAlertsDrawer(false);
    setShowProfileModal(false);
  };

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'overview', label: t.navOverview },
    { id: 'qa', label: t.navQa },
    { id: 'summarizer', label: t.navSummarizer },
    { id: 'mcq', label: t.navMcq },
    { id: 'chat', label: t.navChat },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single text element Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileRailOpen((o) => !o)}
              aria-label="Toggle course sidebar"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              {mobileRailOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              {t.brand}
            </button>
          </div>

          {/* Zone 2: 5 single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setQuickDocId(null);
                    setActiveTab(item.id);
                  }}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.uploadMaterial}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Context Toolbar (Below Header) */}
      <div className="relative border-b border-slate-200 bg-white/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-500">{t.courseLabel}:</span>
            {activeCourse && (
              <select
                value={activeCourse.id}
                onChange={(e) => setActiveCourseId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {workspace.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {uiLang === 'bn' ? c.titleBn : c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Live Upcoming Quiz & Class Notifications Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAlertsDrawer((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                <Bell className="h-3.5 w-3.5 text-blue-600" />
                <span>{t.notificationsBtn}</span>
                {unreadEvents.length > 0 && (
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    ({unreadEvents.length})
                  </span>
                )}
              </button>

              {showAlertsDrawer && (
                <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <span className="text-xs font-semibold text-slate-900">{t.upcomingHeading}</span>
                    <div className="flex items-center gap-3">
                      {unreadEvents.length > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          {t.markAllRead}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAlertsDrawer(false)}
                        aria-label={t.cancel}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {upcomingEvents.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        {t.noNotifications}
                      </p>
                    ) : (
                      upcomingEvents.map((evt) => {
                        const courseInfo = workspace.courses.find((c) => c.id === evt.courseId);
                        const isUnread = !readEventIds.includes(evt.id);
                        return (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={() => {
                              setReadEventIds((prev) =>
                                prev.includes(evt.id) ? prev : [...prev, evt.id],
                              );
                              setActiveCourseId(evt.courseId);
                              setActiveTab('overview');
                              setShowAlertsDrawer(false);
                            }}
                            className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                              isUnread ? 'bg-blue-50/40' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="font-mono font-semibold text-blue-700">
                                {courseInfo?.code || 'COURSE'} · {evt.kind.toUpperCase()}
                              </span>
                              <span className="font-mono tabular-nums text-amber-700">
                                {formatCountdown(evt.startsAt, uiLang)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-slate-900">{evt.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{evt.locationOrLink}</p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {browserAlertPerm !== 'unsupported' && (
                    <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
                      {browserAlertPerm === 'granted' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <Check className="h-3.5 w-3.5" />
                          {t.alertsEnabledLabel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void requestDesktopAlerts()}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          {t.enableBrowserAlerts}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                {t.interfaceLang}:
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setUiLang('en')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    uiLang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setUiLang('bn')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    uiLang === 'bn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:text-red-700 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.signOut}
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex overflow-x-auto border-t border-slate-100 px-4 py-1.5 md:hidden">
          <div className="flex items-center gap-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                  activeTab === item.id ? 'text-blue-700 font-semibold' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Push Notification Banner when Faculty schedules a new Quiz or Class */}
      {liveToast && (
        <div className="mx-auto mt-4 w-full max-w-[1440px] px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-950">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-blue-700 shrink-0" />
              <span>
                <strong>{liveToast.title}</strong> · {liveToast.locationOrLink} ·{' '}
                {formatCountdown(liveToast.startsAt, uiLang)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="Dismiss alert"
              className="text-blue-700 hover:text-blue-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Academic Studio Layout */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-8 px-4 py-6 sm:px-6">
        {/* Left Course & Material Rail */}
        <aside
          className={`${
            mobileRailOpen ? 'fixed inset-y-0 left-0 z-40 w-72 bg-white p-5 shadow-xl' : 'hidden'
          } lg:static lg:block lg:w-64 lg:shrink-0 lg:bg-transparent lg:p-0 lg:shadow-none space-y-6`}
        >
          {mobileRailOpen && (
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 lg:hidden">
              <span className="font-display text-base font-bold">{t.brand}</span>
              <button type="button" onClick={() => setMobileRailOpen(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
          )}

          {/* Verified Account Card (Read-only Role from Server Session) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              {!avatarFailed ? (
                <img
                  src={avatarSrc}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-11 w-11 rounded-full border border-slate-200 object-cover shrink-0"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-600 shrink-0">
                  <User className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {currentUser.fullName}
                </p>
                <p className="text-xs font-medium text-blue-700">
                  {userRole === 'faculty' ? t.facultyRole : t.studentRole} ·{' '}
                  <span className="font-mono text-slate-500">{currentUser.academicId}</span>
                </p>
              </div>
            </div>
            <p className="mt-2.5 truncate text-[11px] text-slate-500">
              {currentUser.email} · {currentUser.department}
            </p>
            {currentUser.contactNumber && (
              <p className="mt-1 truncate font-mono text-[11px] text-slate-600 tabular-nums">
                {currentUser.contactNumber}
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              {t.editProfileBtn}
            </button>
          </div>

          {/* Courses List */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-slate-500">
                {t.coursesHeading}
              </h2>
              {userRole === 'faculty' && (
                <button
                  type="button"
                  onClick={() => setShowNewCourseModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.addCourse}
                </button>
              )}
            </div>

            <div className="mt-3 space-y-1.5">
              {workspace.courses.map((c) => {
                const selected = c.id === activeCourse?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCourseId(c.id);
                      setMobileRailOpen(false);
                    }}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 text-blue-950'
                        : 'border-transparent hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="font-mono text-[11px] font-semibold text-blue-700">{c.code}</p>
                    <p className="mt-0.5 truncate text-xs font-semibold">
                      {uiLang === 'bn' ? c.titleBn : c.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{c.facultyName}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Tool Shortcuts */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Tools</p>
            <div className="mt-2.5 space-y-1">
              {[
                { id: 'qa' as WorkspaceTab, label: t.navQa, icon: BookOpen },
                { id: 'summarizer' as WorkspaceTab, label: t.navSummarizer, icon: FileText },
                { id: 'mcq' as WorkspaceTab, label: t.navMcq, icon: ListChecks },
                { id: 'chat' as WorkspaceTab, label: t.navChat, icon: MessageSquare },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tool.id);
                      setMobileRailOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      activeTab === tool.id
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="min-w-0 flex-1">
          {loadingWorkspace || !activeCourse ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading university workspace...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewPanel
                  uiLang={uiLang}
                  userRole={userRole}
                  authToken={authToken}
                  course={activeCourse}
                  documents={courseDocuments}
                  summaries={courseSummaries}
                  mcqDecks={courseMcqs}
                  events={courseEvents}
                  onNavigate={(tab) => {
                    setQuickDocId(null);
                    setActiveTab(tab);
                  }}
                  onOpenUpload={() => setShowUploadModal(true)}
                  onOpenSchedule={() => setShowScheduleModal(true)}
                  onDeleteDocument={(docId) => void handleDeleteDocument(docId)}
                  onDeleteEvent={(eventId) => void handleDeleteEvent(eventId)}
                  onQuickQa={(docId) => {
                    setQuickDocId(docId);
                    setActiveTab('qa');
                  }}
                  onQuickSummarize={(docId) => {
                    setQuickDocId(docId);
                    setActiveTab('summarizer');
                  }}
                  onQuickMcq={(docId) => {
                    setQuickDocId(docId);
                    setActiveTab('mcq');
                  }}
                />
              )}

              {activeTab === 'qa' && (
                <PdfQaPanel
                  uiLang={uiLang}
                  authToken={authToken}
                  documents={courseDocuments}
                  initialSelectedDocId={quickDocId}
                  onOpenUpload={() => setShowUploadModal(true)}
                />
              )}

              {activeTab === 'summarizer' && (
                <SummarizerPanel
                  uiLang={uiLang}
                  authToken={authToken}
                  courseId={activeCourse.id}
                  documents={courseDocuments}
                  summaries={courseSummaries}
                  initialDocId={quickDocId}
                  onSummaryCreated={(summary: LectureSummary) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      summaries: [summary, ...prev.summaries],
                    }))
                  }
                  onShareToChat={(payload) => handleShareToChat(payload)}
                />
              )}

              {activeTab === 'mcq' && (
                <McqStudioPanel
                  uiLang={uiLang}
                  userRole={userRole}
                  authToken={authToken}
                  courseId={activeCourse.id}
                  documents={courseDocuments}
                  decks={courseMcqs}
                  submissions={courseMcqSubmissions}
                  initialDocId={quickDocId}
                  onDeckCreated={(deck: McqDeck) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      mcqDecks: [deck, ...prev.mcqDecks],
                    }))
                  }
                  onSubmissionCreated={(submission: McqSubmission) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      mcqSubmissions: [submission, ...prev.mcqSubmissions],
                    }))
                  }
                  onSubmissionUpdated={(updated: McqSubmission) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      mcqSubmissions: prev.mcqSubmissions.map((s) =>
                        s.id === updated.id ? updated : s,
                      ),
                    }))
                  }
                  onSubmissionsRefreshed={(cId, freshSubs) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      mcqSubmissions: [
                        ...freshSubs,
                        ...prev.mcqSubmissions.filter((s) => s.courseId !== cId),
                      ],
                    }))
                  }
                  onShareToChat={(payload) => handleShareToChat(payload)}
                />
              )}

              {activeTab === 'chat' && (
                <FacultyChatPanel
                  uiLang={uiLang}
                  authToken={authToken}
                  course={activeCourse}
                  documents={courseDocuments}
                  userName={currentUser.fullName}
                  userRole={userRole}
                  onNavigateToQa={(docId) => {
                    setQuickDocId(docId);
                    setActiveTab('qa');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      {showUploadModal && activeCourse && (
        <UploadMaterialModal
          uiLang={uiLang}
          authToken={authToken}
          courseId={activeCourse.id}
          onClose={() => setShowUploadModal(false)}
          onUploaded={handleUploaded}
        />
      )}

      {showNewCourseModal && userRole === 'faculty' && (
        <NewCourseModal
          uiLang={uiLang}
          authToken={authToken}
          defaultFacultyName={currentUser.fullName}
          defaultDepartment={currentUser.department}
          defaultContact={currentUser.contactNumber ?? ''}
          onClose={() => setShowNewCourseModal(false)}
          onCreated={handleCourseCreated}
        />
      )}

      {showProfileModal && (
        <ProfileModal
          uiLang={uiLang}
          authToken={authToken}
          user={currentUser}
          courses={workspace.courses}
          onClose={() => setShowProfileModal(false)}
          onProfileUpdated={(updatedUser, updatedCourses) => {
            setAuthSession((prev) => (prev ? { ...prev, user: updatedUser } : null));
            if (Array.isArray(updatedCourses)) {
              setWorkspace((prev) => ({ ...prev, courses: updatedCourses }));
            }
          }}
          onCourseAdded={handleCourseCreated}
        />
      )}

      {showScheduleModal && activeCourse && userRole === 'faculty' && (
        <ScheduleEventModal
          uiLang={uiLang}
          authToken={authToken}
          courseId={activeCourse.id}
          onClose={() => setShowScheduleModal(false)}
          onCreated={(created) =>
            setWorkspace((prev) => ({
              ...prev,
              events: prev.events.some((e) => e.id === created.id)
                ? prev.events
                : [...prev.events, created],
            }))
          }
        />
      )}
    </div>
  );
}
