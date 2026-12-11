import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  Send,
  Pin,
  Award,
  Reply,
  Megaphone,
  Loader2,
  Paperclip,
  X,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import type { AcademicDocument, ChatMessage, Course, UILanguage, UserRole } from '../types';
import { COPY } from '../i18n';

interface FacultyChatPanelProps {
  uiLang: UILanguage;
  authToken: string;
  course: Course;
  documents: AcademicDocument[];
  userName: string;
  userRole: UserRole;
  onNavigateToQa: (docId: string) => void;
}

export function FacultyChatPanel({
  uiLang,
  authToken,
  course,
  documents,
  userRole,
  onNavigateToQa,
}: FacultyChatPanelProps) {
  const t = COPY[uiLang];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ChatMessage | null>(null);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState<string>('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [draftingAiForId, setDraftingAiForId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let eventSource: EventSource | null = null;
    setLoadingHistory(true);
    setError(null);

    fetch(`/api/chat/${course.id}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
          setLoadingHistory(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load course messages.');
          setLoadingHistory(false);
        }
      });

    fetch('/api/auth/ticket', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then(({ ticket }) => {
        if (cancelled || !ticket) return;
        eventSource = new EventSource(`/api/chat/stream/${course.id}?ticket=${encodeURIComponent(ticket)}`);
        eventSource.addEventListener('message', (event) => {
          try {
            const incoming = JSON.parse(event.data) as ChatMessage;
            setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          } catch {
            // ignore malformed chunk
          }
        });
        eventSource.addEventListener('update', (event) => {
          try {
            const updated = JSON.parse(event.data) as ChatMessage;
            setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
          } catch {
            // ignore malformed chunk
          }
        });
      })
      .catch(() => {
        // SSE optional fallback
      });

    return () => {
      cancelled = true;
      eventSource?.close();
    };
  }, [course.id, authToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setError(null);
    setSending(true);

    const attachedDoc = documents.find((d) => d.id === selectedAttachmentId);

    try {
      const res = await fetch(`/api/chat/${course.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          text: draft.trim(),
          isAnnouncement: userRole === 'faculty' && isAnnouncement,
          replyToId: replyTarget?.id,
          replyToPreview: replyTarget ? `${replyTarget.senderName}: ${replyTarget.text.slice(0, 70)}` : undefined,
          attachmentType: attachedDoc ? 'document' : undefined,
          attachmentId: attachedDoc?.id,
          attachmentTitle: attachedDoc?.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message.');
      const sent = data as ChatMessage;
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      setDraft('');
      setIsAnnouncement(false);
      setReplyTarget(null);
      setSelectedAttachmentId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const toggleModeration = async (msg: ChatMessage, patch: { pinned?: boolean; endorsedByFaculty?: boolean }) => {
    if (userRole !== 'faculty') return;
    try {
      const res = await fetch(`/api/chat/${course.id}/${msg.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update message.');
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? (data as ChatMessage) : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleAiDraft = async (studentMsg: ChatMessage) => {
    setDraftingAiForId(studentMsg.id);
    setError(null);
    try {
      const res = await fetch('/api/ai/faculty-assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId: course.id,
          studentQuestion: studentMsg.text,
          language: uiLang === 'bn' ? 'bn' : 'bilingual',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft reply.');
      setReplyTarget(studentMsg);
      setDraft(data.draft || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not draft AI reply.');
    } finally {
      setDraftingAiForId(null);
    }
  };

  const pinnedMessages = messages.filter((m) => m.pinned);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.chatHeading}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.chatSubheading}</p>
        </div>
        <p className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
          {course.code} · {course.facultyName}
        </p>
      </div>

      {/* Pinned & Announcement Strip */}
      {pinnedMessages.length > 0 && (
        <section className="rounded-xl border border-blue-200 bg-blue-50/50 px-5 py-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
            <Pin className="h-3.5 w-3.5" />
            <span>{t.pinnedTag}</span>
          </div>
          <div className="mt-2 space-y-2">
            {pinnedMessages.map((pm) => (
              <div key={pm.id} className="text-xs leading-relaxed text-slate-800">
                <span className="font-semibold">{pm.senderName}: </span>
                <span>{pm.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Message Feed */}
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white">
        <div className="max-h-[480px] min-h-[320px] space-y-4 overflow-y-auto p-6">
          {loadingHistory ? (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading discussion...</span>
            </div>
          ) : messages.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No messages in {course.code} yet. Start the conversation below.
            </p>
          ) : (
            messages.map((msg) => {
              const isFaculty = msg.senderRole === 'faculty';
              return (
                <article
                  key={msg.id}
                  className={`rounded-xl border p-4 ${
                    isFaculty
                      ? 'border-blue-200 bg-blue-50/35'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{msg.senderName}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isFaculty ? 'font-medium text-blue-700' : 'text-slate-500'}>
                        {isFaculty ? t.facultyRole : t.studentRole}
                      </span>
                      {msg.isAnnouncement && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <Megaphone className="h-3 w-3" />
                            {t.announcementTag}
                          </span>
                        </>
                      )}
                      {msg.endorsedByFaculty && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <Award className="h-3 w-3" />
                            {t.endorsedTag}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-slate-400">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyTarget(msg)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                      >
                        <Reply className="h-3 w-3" />
                        Reply
                      </button>

                      {userRole === 'faculty' && (
                        <>
                          {!isFaculty && (
                            <button
                              type="button"
                              onClick={() => void handleAiDraft(msg)}
                              disabled={draftingAiForId === msg.id}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 disabled:opacity-50"
                            >
                              {draftingAiForId === msg.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <BookOpen className="h-3 w-3" />
                              )}
                              {t.aiDraftReplyBtn}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void toggleModeration(msg, { pinned: !msg.pinned })}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                          >
                            <Pin className="h-3 w-3" />
                            {msg.pinned ? t.unpinMessage : t.pinMessage}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void toggleModeration(msg, {
                                endorsedByFaculty: !msg.endorsedByFaculty,
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                          >
                            <Award className="h-3 w-3" />
                            {t.endorseMessage}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {msg.replyToPreview && (
                    <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                      {msg.replyToPreview}
                    </div>
                  )}

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {msg.text}
                  </p>

                  {msg.attachmentTitle && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                      <span className="truncate font-medium text-slate-700">
                        <Paperclip className="mr-1.5 inline h-3.5 w-3.5 text-slate-500" />
                        {msg.attachmentTitle}
                      </span>
                      {msg.attachmentType === 'document' && msg.attachmentId && (
                        <button
                          type="button"
                          onClick={() => onNavigateToQa(msg.attachmentId!)}
                          className="font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          {t.launchQa}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} className="space-y-3 border-t border-slate-200 bg-slate-50/70 p-4">
          {replyTarget && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
              <span className="truncate">
                Replying to <strong>{replyTarget.senderName}</strong>: {replyTarget.text}
              </span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                aria-label="Cancel reply"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {documents.length > 0 && (
                <select
                  value={selectedAttachmentId}
                  onChange={(e) => setSelectedAttachmentId(e.target.value)}
                  className="max-w-[240px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Attach course file (optional)</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}

              {userRole === 'faculty' && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isAnnouncement}
                    onChange={(e) => setIsAnnouncement(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />
                  {t.markAnnouncement}
                </label>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={userRole === 'faculty' ? t.chatPlaceholderFaculty : t.chatPlaceholderStudent}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {t.sendMessageBtn}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
