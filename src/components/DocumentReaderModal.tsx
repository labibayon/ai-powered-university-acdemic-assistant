import { useEffect, useState } from 'react';
import { X, Download, FileText, Loader2, AlertCircle } from 'lucide-react';
import type { AcademicDocument, UILanguage } from '../types';
import { COPY } from '../i18n';

interface DocumentReaderModalProps {
  uiLang: UILanguage;
  authToken: string;
  document: AcademicDocument;
  onClose: () => void;
}

export function DocumentReaderModal({
  uiLang,
  authToken,
  document: doc,
  onClose,
}: DocumentReaderModalProps) {
  const t = COPY[uiLang];
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [textBody, setTextBody] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPdfUrl(null);
    setTextBody(null);

    if (doc.kind === 'pdf') {
      fetch('/api/auth/ticket', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error('Unable to authorize document viewer.');
          return res.json();
        })
        .then(({ ticket }: { ticket: string }) => {
          if (cancelled) return;
          setPdfUrl(`/api/documents/${doc.id}/raw?ticket=${encodeURIComponent(ticket)}`);
          setLoading(false);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Unable to open PDF.');
            setLoading(false);
          }
        });
    } else {
      fetch(`/api/documents/${doc.id}/raw`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error('Unable to load lecture notes.');
          return res.text();
        })
        .then((content) => {
          if (cancelled) return;
          setTextBody(content);
          setLoading(false);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Unable to read notes.');
            setLoading(false);
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [doc.id, doc.kind, authToken]);

  const handleDownload = async () => {
    const res = await fetch(`/api/documents/${doc.id}/raw`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = doc.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-xs">
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <FileText className="h-4 w-4 shrink-0 text-blue-600" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900">{doc.title}</h2>
              <p className="truncate text-xs text-slate-500">
                {doc.fileName} · {doc.uploadedBy}
                {doc.uploadedRole === 'faculty' ? ` (${t.facultyRole})` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownload()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadFile}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.cancel}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto bg-slate-100">
          {loading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span>{t.loadingDocument}</span>
            </div>
          ) : error ? (
            <div className="m-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          ) : doc.kind === 'pdf' && pdfUrl ? (
            <iframe
              src={pdfUrl}
              title={doc.title}
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <div className="mx-auto max-w-3xl bg-white p-6 sm:p-10 min-h-full shadow-xs">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                {textBody ?? doc.previewText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
