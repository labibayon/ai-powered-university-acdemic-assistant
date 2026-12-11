import { useState, useEffect, type FormEvent } from 'react';
import {
  CheckCircle2,
  XCircle,
  ListChecks,
  Loader2,
  RotateCcw,
  Share2,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  RefreshCw,
  ClipboardCheck,
  MessageSquareText,
} from 'lucide-react';
import type {
  AcademicDocument,
  McqDeck,
  McqSubmission,
  OutputLanguage,
  UILanguage,
  UserRole,
} from '../types';
import { COPY } from '../i18n';

interface DraftManualQuestion {
  localId: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

interface McqStudioPanelProps {
  uiLang: UILanguage;
  userRole: UserRole;
  authToken: string;
  courseId: string;
  documents: AcademicDocument[];
  decks: McqDeck[];
  submissions: McqSubmission[];
  initialDocId?: string | null;
  onDeckCreated: (deck: McqDeck) => void;
  onSubmissionCreated: (submission: McqSubmission) => void;
  onSubmissionUpdated: (submission: McqSubmission) => void;
  onSubmissionsRefreshed: (courseId: string, submissions: McqSubmission[]) => void;
  onShareToChat: (payload: { title: string; type: 'mcq'; id: string; text: string }) => Promise<void>;
}

function emptyDraftQuestion(): DraftManualQuestion {
  return {
    localId: `draft_${Math.random().toString(36).slice(2, 8)}`,
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
    conceptTag: 'Core Concept',
  };
}

export function McqStudioPanel({
  uiLang,
  userRole,
  authToken,
  courseId,
  documents,
  decks,
  submissions,
  initialDocId,
  onDeckCreated,
  onSubmissionCreated,
  onSubmissionUpdated,
  onSubmissionsRefreshed,
  onShareToChat,
}: McqStudioPanelProps) {
  const t = COPY[uiLang];

  const [studioView, setStudioView] = useState<'studio' | 'submissions'>('studio');
  const [authorMode, setAuthorMode] = useState<'ai' | 'manual'>('ai');

  // AI generator state
  const [sourceMode, setSourceMode] = useState<'doc' | 'paste'>(documents.length > 0 ? 'doc' : 'paste');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [rawText, setRawText] = useState('');
  const [count, setCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<'foundation' | 'intermediate' | 'advanced'>('intermediate');
  const [outputLang, setOutputLang] = useState<OutputLanguage>(uiLang === 'bn' ? 'bn' : 'en');
  const [topicFocus, setTopicFocus] = useState('');

  // Manual quiz builder state
  const [manualTitle, setManualTitle] = useState('');
  const [manualQuestions, setManualQuestions] = useState<DraftManualQuestion[]>([emptyDraftQuestion()]);
  const [savingManual, setSavingManual] = useState(false);

  // Interactive quiz runner state
  const [activeDeck, setActiveDeck] = useState<McqDeck | null>(decks[0] ?? null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [lastSavedScore, setLastSavedScore] = useState<{ score: number; total: number } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);

  // Submissions inspector state
  const [filterDeckId, setFilterDeckId] = useState<string>('all');
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(
    submissions[0]?.id ?? null,
  );
  const [remarkDraft, setRemarkDraft] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [refreshingSubs, setRefreshingSubs] = useState(false);
  const [reviewSavedBanner, setReviewSavedBanner] = useState(false);

  useEffect(() => {
    if (initialDocId && documents.some((d) => d.id === initialDocId)) {
      setSourceMode('doc');
      setSelectedDocId(initialDocId);
      return;
    }
    if (documents.length > 0 && !documents.some((d) => d.id === selectedDocId)) {
      setSelectedDocId(documents[0].id);
    }
  }, [documents, initialDocId, selectedDocId]);

  useEffect(() => {
    if (decks.length > 0 && (!activeDeck || !decks.some((d) => d.id === activeDeck.id))) {
      setActiveDeck(decks[0]);
      setAnswers({});
      setSubmitted(false);
      setLastSavedScore(null);
      setSavedNotice(false);
    } else if (decks.length === 0) {
      setActiveDeck(null);
    }
  }, [decks, activeDeck]);

  const filteredSubmissions = submissions.filter((s) =>
    filterDeckId === 'all' ? true : s.deckId === filterDeckId,
  );

  useEffect(() => {
    if (filteredSubmissions.length > 0) {
      const stillExists = filteredSubmissions.some((s) => s.id === selectedSubmissionId);
      if (!stillExists) {
        setSelectedSubmissionId(filteredSubmissions[0].id);
      }
    } else {
      setSelectedSubmissionId(null);
    }
  }, [filteredSubmissions, selectedSubmissionId]);

  const selectedSubmission =
    filteredSubmissions.find((s) => s.id === selectedSubmissionId) ?? null;

  useEffect(() => {
    setRemarkDraft(selectedSubmission?.facultyRemark ?? '');
    setReviewSavedBanner(false);
  }, [selectedSubmission?.id, selectedSubmission?.facultyRemark]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/mcq', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId,
          documentId: sourceMode === 'doc' ? selectedDocId : undefined,
          rawText: sourceMode === 'paste' ? rawText : undefined,
          count,
          difficulty,
          language: outputLang,
          topicFocus: topicFocus.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate MCQs.');
      const deck = data as McqDeck;
      onDeckCreated(deck);
      setActiveDeck(deck);
      setAnswers({});
      setSubmitted(false);
      setLastSavedScore(null);
      setSavedNotice(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate MCQ quiz.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveManualDeck = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!manualTitle.trim()) {
      setError('Please enter a title for your MCQ quiz.');
      return;
    }
    const validQs = manualQuestions.filter(
      (q) => q.question.trim() && q.options.filter((o) => o.trim()).length >= 2,
    );
    if (validQs.length === 0) {
      setError('Add at least one complete question with options.');
      return;
    }

    setSavingManual(true);
    try {
      const res = await fetch('/api/mcq/decks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId,
          title: manualTitle.trim(),
          difficulty,
          language: outputLang,
          questions: validQs.map((q) => ({
            question: q.question.trim(),
            options: q.options.map((o, idx) => o.trim() || `Option ${idx + 1}`),
            correctIndex: q.correctIndex,
            explanation: q.explanation.trim(),
            conceptTag: q.conceptTag.trim() || 'Course Topic',
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save manual MCQ quiz.');
      const deck = data as McqDeck;
      onDeckCreated(deck);
      setActiveDeck(deck);
      setAnswers({});
      setSubmitted(false);
      setLastSavedScore(null);
      setSavedNotice(false);
      setManualTitle('');
      setManualQuestions([emptyDraftQuestion()]);
      setAuthorMode('ai');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save manual quiz.');
    } finally {
      setSavingManual(false);
    }
  };

  const handleCheckAndSubmitQuiz = async () => {
    if (!activeDeck) return;
    setError(null);
    setSubmittingQuiz(true);
    try {
      const res = await fetch('/api/mcq/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          deckId: activeDeck.id,
          courseId,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not record quiz submission.');
      const saved = data as McqSubmission;
      onSubmissionCreated(saved);
      setSelectedSubmissionId(saved.id);
      setLastSavedScore({ score: saved.score, total: saved.total });
      setSubmitted(true);
      setSavedNotice(true);
    } catch (err) {
      // Still show local answer check while alerting user if save failed
      setSubmitted(true);
      setError(err instanceof Error ? err.message : 'Could not persist submission.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRefreshSubmissions = async () => {
    setRefreshingSubs(true);
    try {
      const res = await fetch(`/api/mcq/submissions?courseId=${encodeURIComponent(courseId)}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { submissions: McqSubmission[] };
        onSubmissionsRefreshed(courseId, data.submissions);
      }
    } finally {
      setRefreshingSubs(false);
    }
  };

  const handleSaveFacultyReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    setSavingReview(true);
    setError(null);
    try {
      const res = await fetch(`/api/mcq/submissions/${selectedSubmission.id}/review`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ facultyRemark: remarkDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save review.');
      onSubmissionUpdated(data as McqSubmission);
      setReviewSavedBanner(true);
      setTimeout(() => setReviewSavedBanner(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSavingReview(false);
    }
  };

  const selectDeck = (deck: McqDeck) => {
    setActiveDeck(deck);
    setAnswers({});
    setSubmitted(false);
    setLastSavedScore(null);
    setSavedNotice(false);
  };

  const localCorrectCount = activeDeck
    ? activeDeck.questions.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;
  const displayScore = lastSavedScore?.score ?? localCorrectCount;
  const displayTotal = lastSavedScore?.total ?? activeDeck?.questions.length ?? 0;

  const handleShare = async (deck: McqDeck) => {
    await onShareToChat({
      title: deck.title,
      type: 'mcq',
      id: deck.id,
      text: `Shared ${deck.questions.length}-question ${deck.difficulty} practice quiz: "${deck.title}".`,
    });
    setSharedId(deck.id);
    setTimeout(() => setSharedId(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.mcqHeading}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.mcqSubheading}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          {/* Studio vs Submissions Segmented Switch */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setStudioView('studio')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioView === 'studio'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.mcqTabStudio}
            </button>
            <button
              type="button"
              onClick={() => {
                setStudioView('submissions');
                void handleRefreshSubmissions();
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioView === 'submissions'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-blue-600" />
              {userRole === 'faculty' ? t.mcqTabSubmissionsFaculty : t.mcqTabSubmissionsStudent}
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                ({submissions.length})
              </span>
            </button>
          </div>

          {studioView === 'studio' && userRole === 'faculty' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-500">{t.outputLanguageLabel}</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                {(['en', 'bn', 'bilingual'] as OutputLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setOutputLang(lang)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      outputLang === lang
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang === 'en' ? t.langEn : lang === 'bn' ? t.langBn : t.langBilingual}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {studioView === 'studio' ? (
        <>
          {/* Author Mode Switcher: Faculty Only (AI Generator + Manual Quiz Builder) */}
          {userRole === 'faculty' && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthorMode('ai');
                    setError(null);
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    authorMode === 'ai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.mcqModeAi}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthorMode('manual');
                    setError(null);
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    authorMode === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.mcqModeManual}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">{t.difficultyLabel}:</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-1">
                  {(['foundation', 'intermediate', 'advanced'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        difficulty === diff ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {diff === 'foundation'
                        ? t.diffFoundation
                        : diff === 'intermediate'
                          ? t.diffIntermediate
                          : t.diffAdvanced}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {authorMode === 'ai' ? (
              <form onSubmit={handleGenerate} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setSourceMode('doc')}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sourceMode === 'doc' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.sourceModeDoc}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceMode('paste')}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sourceMode === 'paste' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t.sourceModePaste}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">{t.questionCountLabel}:</span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[5, 8, 10].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setCount(n)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                            count === n ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {sourceMode === 'doc' ? (
                  documents.length === 0 ? (
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      {t.noMaterials}
                    </p>
                  ) : (
                    <select
                      value={selectedDocId}
                      onChange={(e) => setSelectedDocId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {documents.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.title} ({doc.kind === 'pdf' ? 'PDF' : 'Notes'})
                        </option>
                      ))}
                    </select>
                  )
                ) : (
                  <textarea
                    rows={5}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder={t.pasteNotesPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-600">{t.topicFocusLabel}</label>
                    <input
                      type="text"
                      value={topicFocus}
                      onChange={(e) => setTopicFocus(e.target.value)}
                      placeholder={t.topicFocusPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={
                      loading ||
                      (sourceMode === 'doc' ? !selectedDocId : rawText.trim().length < 20)
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />}
                    {loading ? t.generatingMcqBtn : t.generateMcqBtn}
                  </button>
                </div>
              </form>
            ) : (
              /* Manual MCQ Quiz Builder */
              <form onSubmit={handleSaveManualDeck} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {t.manualQuizTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="e.g. Midterm Prep Quiz 1"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-4">
                  {manualQuestions.map((q, qIdx) => (
                    <div
                      key={q.localId}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {t.manualQuestionLabel} #{qIdx + 1}
                        </span>
                        {manualQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setManualQuestions((prev) =>
                                prev.filter((item) => item.localId !== q.localId),
                              )
                            }
                            className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t.deleteConfirm}
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        required
                        value={q.question}
                        onChange={(e) =>
                          setManualQuestions((prev) =>
                            prev.map((item) =>
                              item.localId === q.localId ? { ...item, question: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Write the MCQ question prompt..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct_${q.localId}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() =>
                                setManualQuestions((prev) =>
                                  prev.map((item) =>
                                    item.localId === q.localId
                                      ? { ...item, correctIndex: optIdx }
                                      : item,
                                  ),
                                )
                              }
                              aria-label={`${t.manualCorrectAnswerLabel} ${String.fromCharCode(65 + optIdx)}`}
                              className="h-4 w-4 text-blue-600"
                            />
                            <span className="font-mono text-xs font-semibold text-slate-500">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <input
                              type="text"
                              required
                              value={opt}
                              onChange={(e) =>
                                setManualQuestions((prev) =>
                                  prev.map((item) => {
                                    if (item.localId !== q.localId) return item;
                                    const nextOpts = [...item.options] as [string, string, string, string];
                                    nextOpts[optIdx] = e.target.value;
                                    return { ...item, options: nextOpts };
                                  }),
                                )
                              }
                              placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={q.conceptTag}
                          onChange={(e) =>
                            setManualQuestions((prev) =>
                              prev.map((item) =>
                                item.localId === q.localId ? { ...item, conceptTag: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Topic / Concept tag"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) =>
                            setManualQuestions((prev) =>
                              prev.map((item) =>
                                item.localId === q.localId ? { ...item, explanation: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder={t.manualExplanationLabel}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setManualQuestions((prev) => [...prev, emptyDraftQuestion()])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.manualAddQuestionBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={savingManual}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingManual ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    {t.manualSaveQuizBtn}
                  </button>
                </div>
              </form>
            )}

            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Saved MCQ Decks */}
          {decks.length === 0 ? (
            userRole === 'student' && (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
                {t.noQuizzesForStudent}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-600">{t.savedDecksHeading}</p>
              <div className="flex flex-wrap gap-2">
                {decks.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => selectDeck(d)}
                    className={`rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                      activeDeck?.id === d.id
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="block max-w-[260px] truncate font-semibold">{d.title}</span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {d.questions.length} Qs · {d.difficulty} · {d.language.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Quiz Player */}
          {activeDeck && (
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {activeDeck.sourceTitle} · {activeDeck.difficulty} · {activeDeck.questions.length} Questions
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{activeDeck.title}</h2>
                </div>

                <div className="flex items-center gap-3">
                  {submitted && (
                    <div className="text-right">
                      <span className="text-xs text-slate-500">{t.scoreLabel}: </span>
                      <span className="font-mono text-base font-semibold text-blue-700 tabular-nums">
                        {displayScore} / {displayTotal}
                      </span>
                    </div>
                  )}
                  {userRole === 'faculty' && (
                    <button
                      type="button"
                      onClick={() => void handleShare(activeDeck)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {sharedId === activeDeck.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          {t.shareSuccess}
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          {t.shareToChat}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {savedNotice && (
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/70 px-6 py-2.5 text-xs text-emerald-900">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {t.submissionSavedNotice}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStudioView('submissions')}
                    className="font-semibold text-emerald-800 hover:underline"
                  >
                    {userRole === 'faculty' ? t.mcqTabSubmissionsFaculty : t.mcqTabSubmissionsStudent}
                  </button>
                </div>
              )}

              <div className="divide-y divide-slate-200">
                {activeDeck.questions.map((q, qIdx) => {
                  const selected = answers[q.id];
                  const isCorrect = selected === q.correctIndex;

                  return (
                    <div key={q.id} className="space-y-3.5 px-6 py-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                          Question {qIdx + 1} · {q.conceptTag}
                        </p>
                        {submitted && (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              isCorrect ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t.correctLabel}
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                {t.incorrectLabel}
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-medium leading-snug text-slate-900">
                        {q.question}
                      </h3>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const chosen = selected === optIdx;
                          const isAnswer = optIdx === q.correctIndex;
                          let stateStyle =
                            'border-slate-200 bg-white text-slate-800 hover:border-slate-300';

                          if (!submitted && chosen) {
                            stateStyle = 'border-blue-600 bg-blue-50 text-blue-950 font-medium';
                          } else if (submitted && isAnswer) {
                            stateStyle = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-medium';
                          } else if (submitted && chosen && !isAnswer) {
                            stateStyle = 'border-red-500 bg-red-50 text-red-950';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${stateStyle}`}
                            >
                              <span className="mt-0.5 font-mono text-xs font-semibold text-slate-500">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span className="leading-snug">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {submitted && q.explanation && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
                          <span className="font-semibold text-slate-900">{t.explanationLabel}: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-xs text-slate-600 tabular-nums">
                  {Object.keys(answers).length} / {activeDeck.questions.length} answered
                </p>
                <div className="flex items-center gap-3">
                  {submitted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        setSubmitted(false);
                        setLastSavedScore(null);
                        setSavedNotice(false);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.resetQuizBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleCheckAndSubmitQuiz()}
                      disabled={submittingQuiz || Object.keys(answers).length === 0}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submittingQuiz && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {t.submitQuizBtn}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        /* Student Submissions & Faculty Answer Checker View */
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={filterDeckId}
                onChange={(e) => setFilterDeckId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All Quizzes ({submissions.length})</option>
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleRefreshSubmissions()}
              disabled={refreshingSubs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingSubs ? 'animate-spin' : ''}`} />
              {t.refreshSubmissionsBtn}
            </button>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
              {t.submissionsEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Submissions List */}
              <div className="space-y-2 lg:col-span-5">
                {filteredSubmissions.map((sub) => {
                  const selected = selectedSubmission?.id === sub.id;
                  const reviewed = Boolean(sub.reviewedAt);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubmissionId(sub.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {sub.studentName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {sub.studentAcademicId} · {sub.studentRole === 'faculty' ? t.facultyRole : t.studentRole}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums shrink-0">
                          {sub.score} / {sub.total}
                        </span>
                      </div>

                      <p className="mt-2 truncate text-xs font-medium text-slate-700">{sub.deckTitle}</p>

                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            reviewed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {reviewed ? t.reviewedStatusLabel : t.pendingReviewLabel}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {new Date(sub.submittedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Answer Sheet Inspector */}
              {selectedSubmission && (
                <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {selectedSubmission.studentName} ·{' '}
                        <span className="font-mono text-xs text-slate-500">
                          {selectedSubmission.studentAcademicId}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">{selectedSubmission.deckTitle}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-500">{t.scoreLabel}: </span>
                      <span className="font-mono text-lg font-semibold text-blue-700 tabular-nums">
                        {selectedSubmission.score} / {selectedSubmission.total}
                      </span>
                    </div>
                  </div>

                  {/* Per-question student answer breakdown */}
                  {(() => {
                    const matchedDeck = decks.find((d) => d.id === selectedSubmission.deckId);
                    if (!matchedDeck) {
                      return (
                        <div className="px-6 py-6 text-xs text-slate-500">
                          Quiz deck details unavailable. Score recorded: {selectedSubmission.score} /{' '}
                          {selectedSubmission.total}.
                        </div>
                      );
                    }
                    return (
                      <div className="divide-y divide-slate-200">
                        {matchedDeck.questions.map((q, idx) => {
                          const pickedIdx = selectedSubmission.answers[q.id];
                          const answered = typeof pickedIdx === 'number';
                          const isCorrect = pickedIdx === q.correctIndex;
                          return (
                            <div key={q.id} className="space-y-2 px-6 py-4">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-slate-500 tabular-nums">
                                  Q{idx + 1} · {q.conceptTag}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                    isCorrect ? 'text-emerald-700' : 'text-red-700'
                                  }`}
                                >
                                  {isCorrect ? (
                                    <>
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      {t.correctLabel}
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="h-3.5 w-3.5" />
                                      {t.incorrectLabel}
                                    </>
                                  )}
                                </span>
                              </div>
                              <p className="text-sm font-medium text-slate-900">{q.question}</p>
                              <div className="space-y-1 text-xs">
                                <p className={isCorrect ? 'text-emerald-800' : 'text-red-700'}>
                                  <span className="font-semibold">{t.studentPickLabel}: </span>
                                  {answered
                                    ? `${String.fromCharCode(65 + pickedIdx)}. ${q.options[pickedIdx] ?? ''}`
                                    : 'No answer selected'}
                                </p>
                                {!isCorrect && (
                                  <p className="text-emerald-800">
                                    <span className="font-semibold">{t.correctAnswerLabel}: </span>
                                    {String.fromCharCode(65 + q.correctIndex)}.{' '}
                                    {q.options[q.correctIndex] ?? ''}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Faculty Feedback / Remark Section */}
                  <div className="border-t border-slate-200 bg-slate-50 p-6">
                    {userRole === 'faculty' ? (
                      <form onSubmit={handleSaveFacultyReview} className="space-y-3">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <MessageSquareText className="h-3.5 w-3.5 text-blue-600" />
                          {t.facultyRemarkLabel}
                        </label>
                        <textarea
                          rows={2}
                          value={remarkDraft}
                          onChange={(e) => setRemarkDraft(e.target.value)}
                          placeholder={t.facultyRemarkPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-3">
                          {reviewSavedBanner ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <Check className="h-3.5 w-3.5" />
                              {t.reviewedStatusLabel}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              {selectedSubmission.reviewedBy
                                ? `${t.reviewedStatusLabel}: ${selectedSubmission.reviewedBy}`
                                : t.pendingReviewLabel}
                            </span>
                          )}
                          <button
                            type="submit"
                            disabled={savingReview}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {savingReview ? '...' : t.saveReviewBtn}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-slate-800">{t.facultyRemarkLabel}</p>
                        {selectedSubmission.facultyRemark ? (
                          <p className="text-slate-700">
                            {selectedSubmission.facultyRemark}{' '}
                            <span className="text-slate-500">— {selectedSubmission.reviewedBy}</span>
                          </p>
                        ) : (
                          <p className="text-slate-500">{t.pendingReviewLabel}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
