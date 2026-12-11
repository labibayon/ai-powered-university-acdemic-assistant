import { useState, useEffect, type FormEvent } from 'react';
import { FileText, Loader2, Share2, Check, AlertCircle } from 'lucide-react';
import type { AcademicDocument, LectureSummary, OutputLanguage, UILanguage } from '../types';
import { COPY } from '../i18n';

interface SummarizerPanelProps {
  uiLang: UILanguage;
  authToken: string;
  courseId: string;
  documents: AcademicDocument[];
  summaries: LectureSummary[];
  initialDocId?: string | null;
  onSummaryCreated: (summary: LectureSummary) => void;
  onShareToChat: (payload: { title: string; type: 'summary'; id: string; text: string }) => Promise<void>;
}

export function SummarizerPanel({
  uiLang,
  authToken,
  courseId,
  documents,
  summaries,
  initialDocId,
  onSummaryCreated,
  onShareToChat,
}: SummarizerPanelProps) {
  const t = COPY[uiLang];
  const [sourceMode, setSourceMode] = useState<'doc' | 'paste'>(documents.length > 0 ? 'doc' : 'paste');
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [rawText, setRawText] = useState('');
  const [outputLang, setOutputLang] = useState<OutputLanguage>(uiLang === 'bn' ? 'bn' : 'en');
  const [depth, setDepth] = useState<'concise' | 'detailed' | 'exam-prep'>('detailed');
  const [activeSummary, setActiveSummary] = useState<LectureSummary | null>(summaries[0] ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);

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
    if (summaries.length > 0 && (!activeSummary || !summaries.some((s) => s.id === activeSummary.id))) {
      setActiveSummary(summaries[0]);
    } else if (summaries.length === 0) {
      setActiveSummary(null);
    }
  }, [summaries, activeSummary]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId,
          documentId: sourceMode === 'doc' ? selectedDocId : undefined,
          rawText: sourceMode === 'paste' ? rawText : undefined,
          language: outputLang,
          depth,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to summarize notes.');
      const created = data as LectureSummary;
      onSummaryCreated(created);
      setActiveSummary(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to summarize lecture notes.');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (summary: LectureSummary) => {
    await onShareToChat({
      title: summary.title,
      type: 'summary',
      id: summary.id,
      text: `Shared study summary "${summary.title}": ${summary.overview}`,
    });
    setSharedId(summary.id);
    setTimeout(() => setSharedId(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.summarizerHeading}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.summarizerSubheading}</p>
        </div>

        <div className="flex flex-col gap-1.5 shrink-0">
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
      </div>

      {/* Generator Form */}
      <form onSubmit={handleGenerate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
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
            <span className="text-xs font-medium text-slate-500">{t.summaryDepthLabel}:</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {(['concise', 'detailed', 'exam-prep'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDepth(d)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    depth === d ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {d === 'concise'
                    ? t.depthConcise
                    : d === 'detailed'
                      ? t.depthDetailed
                      : t.depthExam}
                </button>
              ))}
            </div>
          </div>
        </div>

        {sourceMode === 'doc' ? (
          <div>
            {documents.length === 0 ? (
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
            )}
          </div>
        ) : (
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={t.pasteNotesPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={
              loading ||
              (sourceMode === 'doc' ? !selectedDocId : rawText.trim().length < 20)
            }
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {loading ? t.summarizingBtn : t.generateSummaryBtn}
          </button>
        </div>
      </form>

      {/* Saved Summaries Selector */}
      {summaries.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-600">{t.savedSummariesHeading}</p>
          <div className="flex flex-wrap gap-2">
            {summaries.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSummary(s)}
                className={`rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                  activeSummary?.id === s.id
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span className="block max-w-[260px] truncate font-semibold">{s.title}</span>
                <span className="text-[11px] text-slate-500">
                  {s.language.toUpperCase()} · {s.depth}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Summary Sheet */}
      {activeSummary && (
        <article className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-xs text-slate-500">
                {activeSummary.sourceTitle} · {activeSummary.depth} · {activeSummary.language.toUpperCase()}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">{activeSummary.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => void handleShare(activeSummary)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {sharedId === activeSummary.id ? (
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
          </div>

          <div className="px-6 py-5">
            <h3 className="text-sm font-semibold text-slate-900">{t.overviewTitle}</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {activeSummary.overview}
            </p>
          </div>

          {activeSummary.keyConcepts.length > 0 && (
            <div className="px-6 py-5">
              <h3 className="text-sm font-semibold text-slate-900">{t.keyConceptsTitle}</h3>
              <dl className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeSummary.keyConcepts.map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <dt className="text-sm font-semibold text-slate-900">{item.term}</dt>
                    <dd className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {item.explanation}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {activeSummary.formulasOrFacts.length > 0 && (
            <div className="px-6 py-5">
              <h3 className="text-sm font-semibold text-slate-900">{t.formulasTitle}</h3>
              <ul className="mt-3 space-y-2">
                {activeSummary.formulasOrFacts.map((formula, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800"
                  >
                    {formula}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeSummary.examTakeaways.length > 0 && (
            <div className="px-6 py-5">
              <h3 className="text-sm font-semibold text-slate-900">{t.examTakeawaysTitle}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {activeSummary.examTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
