import { useState, type FormEvent } from 'react';
import { X, Check, AlertCircle, Plus, Phone, BookOpen, UserCheck } from 'lucide-react';
import type { AuthUser, Course, UILanguage } from '../types';
import { COPY } from '../i18n';

interface ProfileModalProps {
  uiLang: UILanguage;
  authToken: string;
  user: AuthUser;
  courses: Course[];
  onClose: () => void;
  onProfileUpdated: (user: AuthUser, updatedCourses?: Course[]) => void;
  onCourseAdded: (course: Course) => void;
}

export function ProfileModal({
  uiLang,
  authToken,
  user,
  courses,
  onClose,
  onProfileUpdated,
  onCourseAdded,
}: ProfileModalProps) {
  const t = COPY[uiLang];

  const [fullName, setFullName] = useState(user.fullName);
  const [department, setDepartment] = useState(user.department);
  const [contactNumber, setContactNumber] = useState(user.contactNumber ?? '');
  const [teachingCourseIds, setTeachingCourseIds] = useState<string[]>(() => {
    const preAssigned = new Set(user.teachingCourseIds ?? []);
    for (const c of courses) {
      if (c.facultyUserId === user.id || c.facultyName.toLowerCase() === user.fullName.toLowerCase()) {
        preAssigned.add(c.id);
      }
    }
    return Array.from(preAssigned);
  });

  // Inline "Add New Course to Faculty Profile" state
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTitleBn, setNewTitleBn] = useState('');
  const [newSemester, setNewSemester] = useState('Fall 2026');

  const [saving, setSaving] = useState(false);
  const [addingCourse, setAddingCourse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const toggleCourse = (courseId: string) => {
    setTeachingCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          department: department.trim(),
          contactNumber: contactNumber.trim(),
          teachingCourseIds: user.role === 'faculty' ? teachingCourseIds : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update profile.');
      onProfileUpdated(data.user as AuthUser, data.courses as Course[]);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCourseInProfile = async () => {
    setError(null);
    if (!newCode.trim() || !newTitle.trim()) {
      setError('Course code and title are required.');
      return;
    }
    setAddingCourse(true);
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          code: newCode.trim(),
          title: newTitle.trim(),
          titleBn: newTitleBn.trim() || newTitle.trim(),
          facultyName: fullName.trim() || user.fullName,
          facultyContact: contactNumber.trim() || user.contactNumber || '',
          department: department.trim() || user.department,
          semester: newSemester.trim() || 'Fall 2026',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create course.');
      const created = data as Course;
      onCourseAdded(created);
      const nextTeachingIds = Array.from(new Set([...teachingCourseIds, created.id]));
      setTeachingCourseIds(nextTeachingIds);
      onProfileUpdated({
        ...user,
        fullName: fullName.trim() || user.fullName,
        department: department.trim() || user.department,
        contactNumber: contactNumber.trim() || user.contactNumber,
        teachingCourseIds: nextTeachingIds,
      });
      setNewCode('');
      setNewTitle('');
      setNewTitleBn('');
      setShowAddCourse(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add course.');
    } finally {
      setAddingCourse(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{t.profileModalTitle}</h2>
              <p className="text-xs text-slate-500">
                {user.role === 'faculty' ? t.facultyRole : t.studentRole} · {user.academicId} · {user.email}
              </p>
            </div>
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

        <form onSubmit={handleSaveProfile} className="space-y-5 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {savedBanner && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{t.profileSavedMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">{t.authFullNameLabel}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.departmentLabel}</label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Phone className="h-3.5 w-3.5 text-blue-600" />
              {t.contactNumberLabel}
            </label>
            <input
              type="tel"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="+880 17XX-XXXXXX"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {/* Faculty Teaching Courses Management */}
          {user.role === 'faculty' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    {t.myCoursesHeading}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{t.assignCoursesHint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCourse((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.addCourseToProfileBtn}
                </button>
              </div>

              {showAddCourse && (
                <div className="space-y-3 rounded-lg border border-blue-200 bg-white p-3.5">
                  <p className="text-xs font-semibold text-slate-800">{t.addCourseToProfileTitle}</p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      placeholder="CSE 412"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={t.courseNameLabel}
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={newTitleBn}
                      onChange={(e) => setNewTitleBn(e.target.value)}
                      placeholder={t.courseNameBnLabel}
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newSemester}
                      onChange={(e) => setNewSemester(e.target.value)}
                      placeholder="Fall 2026"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddCourse(false)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={addingCourse}
                      onClick={() => void handleCreateCourseInProfile()}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {addingCourse ? '...' : t.addCourseToProfileBtn}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {courses.map((course) => {
                  const checked = teachingCourseIds.includes(course.id);
                  return (
                    <label
                      key={course.id}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                        checked ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCourse(course.id)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            <span className="font-mono text-blue-700">{course.code}</span> ·{' '}
                            {uiLang === 'bn' ? course.titleBn : course.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {course.facultyName}
                            {course.facultyContact ? ` · ${course.facultyContact}` : ''}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? '...' : t.saveProfileBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
