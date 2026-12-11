import { useState, type FormEvent } from 'react';
import { X, AlertCircle, CalendarClock } from 'lucide-react';
import type { AcademicEvent, AcademicEventKind, UILanguage } from '../types';
import { COPY } from '../i18n';

interface ScheduleEventModalProps {
  uiLang: UILanguage;
  authToken: string;
  courseId: string;
  onClose: () => void;
  onCreated: (event: AcademicEvent) => void;
}

export function ScheduleEventModal({
  uiLang,
  authToken,
  courseId,
  onClose,
  onCreated,
}: ScheduleEventModalProps) {
  const t = COPY[uiLang];
  const defaultDate = new Date(Date.now() + 1000 * 60 * 60 * 4);
  const localIso = new Date(defaultDate.getTime() - defaultDate.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const [kind, setKind] = useState<AcademicEventKind>('quiz');
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState(localIso);
  const [locationOrLink, setLocationOrLink] = useState('');
  const [syllabusNote, setSyllabusNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !startsAt) {
      setError('Please enter a title and date/time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId,
          kind,
          title: title.trim(),
          startsAt: new Date(startsAt).toISOString(),
          locationOrLink: locationOrLink.trim() || 'TBA',
          syllabusNote: syllabusNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not schedule event.');
      onCreated(data as AcademicEvent);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">{t.scheduleBtn}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="inline-flex w-full rounded-lg bg-slate-100 p-1">
            {(['quiz', 'class', 'assignment'] as AcademicEventKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                  kind === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {k === 'quiz'
                  ? t.eventKindQuiz
                  : k === 'class'
                    ? t.eventKindClass
                    : t.eventKindAssignment}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.eventTitleLabel}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={kind === 'quiz' ? 'e.g. Quiz 3: Neural Backpropagation' : 'e.g. Extra Review Session'}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.eventTimeLabel}</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.eventLocationLabel}</label>
            <input
              type="text"
              value={locationOrLink}
              onChange={(e) => setLocationOrLink(e.target.value)}
              placeholder="Room UB-402 or Zoom Link"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.eventSyllabusLabel}</label>
            <textarea
              rows={2}
              value={syllabusNote}
              onChange={(e) => setSyllabusNote(e.target.value)}
              placeholder="Chapters or lecture notes included..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '...' : t.scheduleBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
