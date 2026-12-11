import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X, AlertCircle } from 'lucide-react';
import type { AcademicDocument, UILanguage } from '../types';
import { COPY } from '../i18n';

interface UploadMaterialModalProps {
  uiLang: UILanguage;
  authToken: string;
  courseId: string;
  onClose: () => void;
  onUploaded: (doc: AcademicDocument) => void;
}

export function UploadMaterialModal({
  uiLang,
  authToken,
  courseId,
  onClose,
  onUploaded,
}: UploadMaterialModalProps) {
  const t = COPY[uiLang];
  const [title, setTitle] = useState('');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('text/plain');
  const [base64Data, setBase64Data] = useState('');
  const [textContent, setTextContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('File exceeds 15 MB limit.');
      return;
    }

    setFileName(file.name);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setMimeType(isPdf ? 'application/pdf' : 'text/plain');

    const reader = new FileReader();
    if (isPdf) {
      reader.onload = () => {
        setBase64Data(typeof reader.result === 'string' ? reader.result : '');
        setTextContent('');
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        setTextContent(typeof reader.result === 'string' ? reader.result : '');
        setBase64Data('');
      };
      reader.readAsText(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter a material title.');
      return;
    }
    if (!base64Data && !textContent.trim()) {
      setError('Please pick a PDF/text file or paste lecture notes.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          courseId,
          title: title.trim(),
          fileName: fileName || `${title.trim().replace(/\s+/g, '_')}.txt`,
          mimeType: base64Data ? 'application/pdf' : mimeType,
          base64Data: base64Data || undefined,
          textContent: textContent.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed.');
      }
      onUploaded(data as AcademicDocument);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload material.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{t.uploadModalTitle}</h2>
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
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.uploadDocTitle}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Week 5: Backpropagation Slides"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.uploadFilePick}</label>
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-medium text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/40">
              <Upload className="h-4 w-4 text-blue-600" />
              <span className="truncate">{fileName || 'Select .pdf, .txt, or .md file'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">{t.uploadOrPaste}</label>
            <textarea
              rows={5}
              value={textContent}
              onChange={(e) => {
                setTextContent(e.target.value);
                if (e.target.value.trim()) setBase64Data('');
              }}
              placeholder={t.pasteNotesPlaceholder}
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
              {submitting ? '...' : t.uploadSubmit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
