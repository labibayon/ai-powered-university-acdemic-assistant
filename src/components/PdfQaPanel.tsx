import { useState, useEffect, type FormEvent } from 'react';
import { BookOpen, CheckSquare, Loader2, Send, Square, Plus, AlertCircle, Eye } from 'lucide-react';
import type { AcademicDocument, OutputLanguage, QaAnswer, QaTurn, UILanguage } from '../types';
import { COPY } from '../i18n';
import { DocumentReaderModal } from './DocumentReaderModal';

interface PdfQaPanelProps {
  uiLang: UILanguage;
  authToken: string;
  documents: AcademicDocument[];
  initialSelectedDocId?: string | null;
  onOpenUpload: () => void;
}

export function PdfQaPanel({
  uiLang,
  authToken,
  documents,
  initialSelectedDocId,
  onOpenUpload,
}: PdfQaPanelProps) {
  const t = COPY[uiLang];
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [outputLang, setOutputLang] = useState<OutputLanguage>(uiLang === 'bn' ? 'bn' : 'en');
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<QaTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readingDoc, setReadingDoc] = useState<AcademicDocument | null>(null);

  useEffect(() => {
    if (initialSelectedDocId && documents.some((d) => d.id === initialSelectedDocId)) {
      setSelectedDocIds([initialSelectedDocId]);
      return;
    }
    if (documents.length > 0) {
      setSelectedDocIds((prev) => {
        const valid = prev.filter((id) => documents.some((d) => d.id === id));
        return valid.length > 0 ? valid : [documents[0].id];
      });
    } else {
      setSelectedDocIds([]);
    }
  }, [documents, initialSelectedDocId]);

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const askQuestion = async (promptText: string) => {
    if (!promptText.trim() || selectedDocIds.length === 0 || loading) return;
    setError(null);

    const userTurn: QaTurn = {
      id: `turn_${Date.now()}`,
      role: 'user',
      text: promptText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setQuestion('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/qa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          documentIds: selectedDocIds,
          question: userTurn.text,
          language: outputLang,
          history: turns.slice(-4).map((item) => ({ role: item.role, text: item.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to answer from documents.');
      }

      const answerData = data as QaAnswer;
      const assistantTurn: QaTurn = {
        id: `turn_${Date.now()}_ai`,
        role: 'assistant',
        text: answerData.answer,
        result: answerData,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setTurns((prev) => [...prev, assistantTurn]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  return (
    <div className="space-y-6">
      {/* Header & Language Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.qaHeading}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.qaSubheading}</p>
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

      {/* Grounding Source Selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold tracking-wide text-slate-700">
            {t.qaSelectDocs} ({selectedDocIds.length}/{documents.length})
          </span>
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.uploadMaterial}
          </button>
        </div>

        {documents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t.noMaterials}</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => {
              const checked = selectedDocIds.includes(doc.id);
              return (
                <div
                  key={doc.id}
                  className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 transition-colors ${
                    checked
                      ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleDoc(doc.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-4 w-4 text-blue-600 shrink-0" />
                    ) : (
                      <Square className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{doc.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {doc.kind === 'pdf' ? 'PDF' : 'Notes'} · {doc.uploadedBy}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-50 shrink-0"
                  >
                    <Eye className="h-3 w-3" />
                    {t.readMaterial}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Conversation Transcript */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="max-h-[520px] min-h-[280px] space-y-6 overflow-y-auto p-6">
          {turns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-blue-700">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">{t.qaEmptyTitle}</h2>
              <p className="mt-1.5 max-w-lg text-sm text-slate-500">{t.qaEmptyBody}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  'Summarize the key equations and intuition in plain words.',
                  'এই লেকচারের মূল ধারণাগুলো বাংলায় সহজভাবে বুঝিয়ে দাও।',
                  'What are the most likely midterm exam questions from this file?',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void askQuestion(sample)}
                    disabled={selectedDocIds.length === 0 || loading}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={
                  turn.role === 'user'
                    ? 'ml-auto max-w-2xl rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3'
                    : 'space-y-4 border-b border-slate-100 pb-6 last:border-b-0 last:pb-0'
                }
              >
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {turn.role === 'user' ? 'Question' : 'Grounded Answer'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{turn.timestamp}</span>
                </div>
                <div className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {turn.text}
                </div>

                {turn.result && (
                  <div className="space-y-4 pt-2">
                    {turn.result.confidenceNote && (
                      <p className="text-xs font-medium text-emerald-700">
                        {turn.result.confidenceNote}
                      </p>
                    )}

                    {turn.result.citations.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600">{t.qaCitations}</p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {turn.result.citations.map((cite, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                            >
                              <p className="font-semibold text-slate-800">
                                {cite.sourceTitle} · <span className="font-mono">{cite.sectionOrPage}</span>
                              </p>
                              <p className="mt-1 text-slate-600">{cite.excerpt}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {turn.result.followUpQuestions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600">{t.qaFollowUps}</p>
                        <div className="flex flex-wrap gap-2">
                          {turn.result.followUpQuestions.map((fq, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => void askQuestion(fq)}
                              disabled={loading}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-50"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span>{t.qaThinking}</span>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.qaPlaceholder}
            disabled={selectedDocIds.length === 0 || loading}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!question.trim() || selectedDocIds.length === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            {t.qaAskButton}
          </button>
        </form>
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
