import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'academic-store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL_NAME = 'gemini-4-hydrogen';

function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(plain, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface SessionPayload {
  uid: string;
  role: 'student' | 'faculty';
  purpose: 'session' | 'ticket';
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string, expectedPurpose: 'session' | 'ticket'): SessionPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (parsed.purpose !== expectedPurpose || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface CourseRecord {
  id: string;
  code: string;
  title: string;
  titleBn: string;
  facultyName: string;
  facultyTitle: string;
  facultyUserId?: string;
  facultyContact?: string;
  department: string;
  semester: string;
  description: string;
}

interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'faculty';
  academicId: string;
  department: string;
  contactNumber?: string;
  teachingCourseIds?: string[];
  passwordHash: string;
  createdAt: string;
}

interface DocumentRecord {
  id: string;
  courseId: string;
  ownerId?: string;
  title: string;
  fileName: string;
  kind: 'pdf' | 'notes';
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedRole: 'student' | 'faculty';
  createdAt: string;
  previewText: string;
  storageFile: string;
  pageCountHint?: number;
}

interface SummaryRecord {
  id: string;
  courseId: string;
  sourceTitle: string;
  language: 'en' | 'bn' | 'bilingual';
  depth: 'concise' | 'detailed' | 'exam-prep';
  title: string;
  overview: string;
  keyConcepts: { term: string; explanation: string }[];
  formulasOrFacts: string[];
  examTakeaways: string[];
  createdAt: string;
}

interface McqDeckRecord {
  id: string;
  courseId: string;
  sourceTitle: string;
  language: 'en' | 'bn' | 'bilingual';
  difficulty: 'foundation' | 'intermediate' | 'advanced';
  title: string;
  questions: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    conceptTag: string;
  }[];
  createdAt: string;
}

interface McqSubmissionRecord {
  id: string;
  deckId: string;
  deckTitle: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentAcademicId: string;
  studentRole: 'student' | 'faculty';
  answers: Record<string, number>;
  score: number;
  total: number;
  submittedAt: string;
  facultyRemark?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

interface ChatMessageRecord {
  id: string;
  courseId: string;
  senderId?: string;
  senderName: string;
  senderRole: 'student' | 'faculty';
  text: string;
  createdAt: string;
  isAnnouncement?: boolean;
  pinned?: boolean;
  endorsedByFaculty?: boolean;
  replyToId?: string;
  replyToPreview?: string;
  attachmentTitle?: string;
  attachmentType?: 'document' | 'summary' | 'mcq';
  attachmentId?: string;
}

interface AcademicEventRecord {
  id: string;
  courseId: string;
  kind: 'quiz' | 'class' | 'assignment';
  title: string;
  startsAt: string;
  locationOrLink: string;
  syllabusNote: string;
  createdBy: string;
  createdAt: string;
}

interface AcademicStore {
  users: UserRecord[];
  facultyInviteCodeHash?: string;
  courses: CourseRecord[];
  documents: DocumentRecord[];
  summaries: SummaryRecord[];
  mcqDecks: McqDeckRecord[];
  mcqSubmissions: McqSubmissionRecord[];
  messages: ChatMessageRecord[];
  events: AcademicEventRecord[];
}

function createInitialStore(): AcademicStore {
  const cseDocId = 'doc_cse301_week4';
  const eeeDocId = 'doc_eee204_week3';
  const banDocId = 'doc_gen102_week2';

  const cseSampleNotes = `CSE 301: Machine Learning & Neural Systems — Week 4 Lecture Notes
Topic: Supervised Learning, Gradient Descent, Regularization, and Bias-Variance Tradeoff

1. Empirical Risk Minimization & Loss Functions
In supervised learning, given dataset D = {(x_i, y_i)} for i = 1..N, we learn hypothesis h_theta(x) minimizing empirical loss L(theta) = (1/N) * sum(l(h_theta(x_i), y_i)).
- Mean Squared Error (MSE) for regression: L = (1/N) * sum((y_hat_i - y_i)^2)
- Binary Cross-Entropy for classification: L = -(1/N) * sum(y_i * log(p_i) + (1 - y_i) * log(1 - p_i))

2. Gradient Descent Variants
- Batch Gradient Descent computes gradient over all N samples per step; stable convergence but slow for large N.
- Stochastic Gradient Descent (SGD) updates weights using 1 sample at a time; noisy trajectory helps escape shallow local minima.
- Mini-Batch Gradient Descent (batch size 32-256) balances vectorized GPU efficiency and convergence stability.
Update rule: theta_{t+1} = theta_t - eta * grad(L(theta_t)), where eta is the learning rate.

3. Bias-Variance Tradeoff & Regularization
Total expected error decomposes into Bias^2 + Variance + Irreducible Noise.
- High Bias (Underfitting): Model too simple, misses underlying signal; high training and validation error.
- High Variance (Overfitting): Model memorizes training noise; low training error, high validation error.
- L2 Regularization (Ridge): Adds lambda * ||w||_2^2 penalty, shrinking weights smoothly toward zero.
- L1 Regularization (Lasso): Adds lambda * ||w||_1 penalty, inducing sparsity for automatic feature selection.
- Early Stopping & Dropout (p = 0.2 to 0.5) prevent co-adaptation of hidden units in neural networks.`;

  const eeeSampleNotes = `EEE 204: Signals, Systems & Transforms — Week 3 Lecture Notes
Topic: LTI Systems, Convolution, and Continuous-Time Fourier Transform (CTFT)

1. Linear Time-Invariant (LTI) Systems
A system T is linear if T{a*x1(t) + b*x2(t)} = a*T{x1(t)} + b*T{x2(t)} (superposition + homogeneity).
It is time-invariant if shifting input x(t - t0) produces y(t - t0).
Any LTI system is completely characterized by its impulse response h(t) = T{delta(t)}.
Output y(t) = x(t) * h(t) = integral from -inf to +inf of x(tau) * h(t - tau) d(tau).

2. BIBO Stability & Causality
- Causality: h(t) = 0 for all t < 0 (output depends only on present and past inputs).
- BIBO Stability: A bounded input produces a bounded output if and only if the impulse response is absolutely integrable: integral |h(t)| dt < infinity.

3. Continuous-Time Fourier Transform (CTFT)
Analysis equation: X(j*omega) = integral x(t) * e^(-j*omega*t) dt
Synthesis equation: x(t) = (1 / 2*pi) * integral X(j*omega) * e^(j*omega*t) d(omega)
Key Property — Convolution in Time becomes Multiplication in Frequency:
y(t) = x(t) * h(t)  <==>  Y(j*omega) = X(j*omega) * H(j*omega), where H(j*omega) is the frequency response.`;

  const banSampleNotes = `GEN 102: বাংলাদেশ অধ্যয়ন ও একাডেমিক বাংলা — ২য় সপ্তাহের লেকচার নোট
বিষয়: ১৯৫২ সালের ভাষা আন্দোলন, সাংস্কৃতিক জাগরণ এবং প্রমিত বাংলা গদ্য রচনা

১. ভাষা আন্দোলনের ঐতিহাসিক পটভূমি (১৯৪৭–১৯৫২)
১৯৪৭ সালে দেশভাগের পর পাকিস্তানের সংখ্যাগরিষ্ঠ জনগণের ভাষা বাংলা হওয়া সত্ত্বেও উর্দুকে একমাত্র রাষ্ট্রভাষা করার উদ্যোগ নেওয়া হয়।
- ১৯৪৭ সালের ২ সেপ্টেম্বর ঢাকা বিশ্ববিদ্যালয়ের অধ্যাপক ও শিক্ষার্থীদের উদ্যোগে 'তমদ্দুন মজলিস' গঠিত হয়।
- ১৯৪৮ সালের ২৩ ফেব্রুয়ারি গণপরিষদে ধীরেন্দ্রনাথ দত্ত বাংলাকে অন্যতম রাষ্ট্রভাষা করার দাবি উত্থাপন করেন।
- ১৯৫২ সালের ২১ ফেব্রুয়ারি (৮ ফাল্গুন ১৩৫৮) ঢাকা মেডিকেল কলেজ প্রাঙ্গণে ১৪৪ ধারা ভঙ্গের মিছিলে পুলিশের গুলিতে সালাম, বরকত, রফিক, জব্বার ও শফিউর শহীদ হন।
- ১৯৫৬ সালের সংবিধানে বাংলাকে পাকিস্তানের অন্যতম রাষ্ট্রভাষা হিসেবে স্বীকৃতি দেওয়া হয় এবং ১৯৯৯ সালে ইউনেস্কো ২১ ফেব্রুয়ারিকে 'আন্তর্জাতিক মাতৃভাষা দিবস' ঘোষণা করে।

২. একাডেমিক ও প্রমিত বাংলা রচনার নিয়মাবলি
- প্রমিত বানানরীতি (বাংলা একাডেমি অনুসরণ): তৎসম ও অতৎসম শব্দের ণ-ত্ব ও ষ-ত্ব বিধান যথাযথভাবে প্রয়োগ।
- সাধু ও চলিত ভাষার মিশ্রণ পরিহার করা।
- উদ্ধৃতি ও তথ্যসূত্র (Citation) স্পষ্টভাবে উল্লেখ করা।`;

  fs.writeFileSync(path.join(UPLOADS_DIR, `${cseDocId}.txt`), cseSampleNotes, 'utf8');
  fs.writeFileSync(path.join(UPLOADS_DIR, `${eeeDocId}.txt`), eeeSampleNotes, 'utf8');
  fs.writeFileSync(path.join(UPLOADS_DIR, `${banDocId}.txt`), banSampleNotes, 'utf8');

  const now = Date.now();

  return {
    users: [],
    courses: [
      {
        id: 'course_cse301',
        code: 'CSE 301',
        title: 'Machine Learning & Neural Systems',
        titleBn: 'মেশিন লার্নিং ও নিউরাল সিস্টেমস',
        facultyName: 'Dr. Ariful Rahman',
        facultyTitle: 'Associate Professor, Dept. of CSE',
        facultyContact: '+880 1711-000301',
        department: 'Computer Science & Engineering',
        semester: 'Fall 2026',
        description: 'Supervised learning, optimization, regularization, and deep neural architectures.',
      },
      {
        id: 'course_eee204',
        code: 'EEE 204',
        title: 'Signals, Systems & Transforms',
        titleBn: 'সিগন্যাল, সিস্টেম ও ট্রান্সফর্মস',
        facultyName: 'Prof. Tasnim Jahan',
        facultyTitle: 'Professor, Dept. of EEE',
        facultyContact: '+880 1711-000204',
        department: 'Electrical & Electronic Engineering',
        semester: 'Fall 2026',
        description: 'LTI systems, convolution, Fourier analysis, Laplace and Z-transforms.',
      },
      {
        id: 'course_gen102',
        code: 'GEN 102',
        title: 'Bangladesh Studies & Academic Bangla',
        titleBn: 'বাংলাদেশ অধ্যয়ন ও একাডেমিক বাংলা',
        facultyName: 'Dr. Farhana Kabir',
        facultyTitle: 'Assistant Professor, Dept. of Humanities',
        facultyContact: '+880 1711-000102',
        department: 'General Education',
        semester: 'Fall 2026',
        description: 'History of the Language Movement, cultural heritage, and standard Bangla academic writing.',
      },
    ],
    documents: [
      {
        id: cseDocId,
        courseId: 'course_cse301',
        title: 'Week 4: Gradient Descent & Regularization',
        fileName: 'CSE301_Week4_Notes.txt',
        kind: 'notes',
        mimeType: 'text/plain',
        sizeBytes: Buffer.byteLength(cseSampleNotes, 'utf8'),
        uploadedBy: 'Dr. Ariful Rahman',
        uploadedRole: 'faculty',
        createdAt: new Date(now - 1000 * 60 * 180).toISOString(),
        previewText: cseSampleNotes.slice(0, 260),
        storageFile: `${cseDocId}.txt`,
      },
      {
        id: eeeDocId,
        courseId: 'course_eee204',
        title: 'Week 3: LTI Systems & Fourier Transform',
        fileName: 'EEE204_Week3_Fourier.txt',
        kind: 'notes',
        mimeType: 'text/plain',
        sizeBytes: Buffer.byteLength(eeeSampleNotes, 'utf8'),
        uploadedBy: 'Prof. Tasnim Jahan',
        uploadedRole: 'faculty',
        createdAt: new Date(now - 1000 * 60 * 140).toISOString(),
        previewText: eeeSampleNotes.slice(0, 260),
        storageFile: `${eeeDocId}.txt`,
      },
      {
        id: banDocId,
        courseId: 'course_gen102',
        title: 'সপ্তাহ ২: ১৯৫২-এর ভাষা আন্দোলন ও প্রমিত বাংলা',
        fileName: 'GEN102_Week2_Bangla.txt',
        kind: 'notes',
        mimeType: 'text/plain',
        sizeBytes: Buffer.byteLength(banSampleNotes, 'utf8'),
        uploadedBy: 'Dr. Farhana Kabir',
        uploadedRole: 'faculty',
        createdAt: new Date(now - 1000 * 60 * 90).toISOString(),
        previewText: banSampleNotes.slice(0, 260),
        storageFile: `${banDocId}.txt`,
      },
    ],
    summaries: [],
    mcqDecks: [
      {
        id: 'mcq_cse301_starter',
        courseId: 'course_cse301',
        sourceTitle: 'Week 4: Gradient Descent & Regularization',
        language: 'en',
        difficulty: 'intermediate',
        title: 'Week 4 Diagnostic Quiz: Optimization & Regularization',
        questions: [
          {
            id: 'q_seed_1',
            question: 'Which regularization penalty induces exact sparsity by driving irrelevant feature weights to zero?',
            options: [
              'L2 Regularization (Ridge)',
              'L1 Regularization (Lasso)',
              'Batch Normalization',
              'Learning Rate Decay',
            ],
            correctIndex: 1,
            explanation: 'L1 (Lasso) adds a diamond-shaped constraint region whose corners lie on coordinate axes, causing weights to hit zero exactly.',
            conceptTag: 'Regularization',
          },
          {
            id: 'q_seed_2',
            question: 'What characterizes a model suffering from High Variance (Overfitting)?',
            options: [
              'High training error and high validation error',
              'Low training error but significantly higher validation error',
              'Zero gradient norm on validation data',
              'Identical loss curves on training and test splits',
            ],
            correctIndex: 1,
            explanation: 'An overfit model memorizes noise in the training split, yielding very low training error but poor generalization on validation data.',
            conceptTag: 'Bias-Variance Tradeoff',
          },
          {
            id: 'q_seed_3',
            question: 'Which gradient descent variant updates weights using one training sample at a time?',
            options: [
              'Batch Gradient Descent',
              'Stochastic Gradient Descent (SGD)',
              'Newton-Raphson Full Hessian',
              'Conjugate Gradient',
            ],
            correctIndex: 1,
            explanation: 'Stochastic Gradient Descent computes the gradient from a single sample per step, introducing beneficial noise that helps escape shallow local minima.',
            conceptTag: 'Gradient Descent',
          },
        ],
        createdAt: new Date(now - 1000 * 60 * 100).toISOString(),
      },
    ],
    mcqSubmissions: [],
    messages: [
      {
        id: 'msg_1',
        courseId: 'course_cse301',
        senderName: 'Dr. Ariful Rahman',
        senderRole: 'faculty',
        text: 'Welcome to Week 4 Office Hours. Upload your lab PDFs or ask questions on L1 vs L2 regularization in English or বাংলা.',
        createdAt: new Date(now - 1000 * 60 * 75).toISOString(),
        isAnnouncement: true,
        pinned: true,
      },
      {
        id: 'msg_2',
        courseId: 'course_cse301',
        senderName: 'Nadia Chowdhury',
        senderRole: 'student',
        text: 'স্যার, Lasso (L1) regularization কীভাবে অপ্রয়োজনীয় ফিচারগুলোর weight ঠিক শূন্য করে দেয়? Ridge (L2)-এর সাথে মূল পার্থক্যটা একটু বুঝিয়ে দেবেন?',
        createdAt: new Date(now - 1000 * 60 * 42).toISOString(),
      },
      {
        id: 'msg_3',
        courseId: 'course_cse301',
        senderName: 'Dr. Ariful Rahman',
        senderRole: 'faculty',
        text: 'দারুণ প্রশ্ন, নাদিয়া! জ্যামিতিকভাবে L1 constraint অঞ্চলটি একটি diamond (rhombus), যার তীক্ষ্ণ কোণগুলো অক্ষের (axes) ওপর থাকে। তাই loss contour সাধারণত এই কোণগুলোতে স্পর্শ করে, ফলে নির্দিষ্ট weight ঠিক 0 হয়ে যায়। অন্যদিকে L2 হলো বৃত্তাকার, তাই weight ছোট হলেও পুরোপুরি 0 হয় না।',
        createdAt: new Date(now - 1000 * 60 * 28).toISOString(),
        endorsedByFaculty: true,
        replyToId: 'msg_2',
        replyToPreview: 'স্যার, Lasso (L1) regularization কীভাবে...',
      },
      {
        id: 'msg_4',
        courseId: 'course_eee204',
        senderName: 'Prof. Tasnim Jahan',
        senderRole: 'faculty',
        text: 'Reminder: Review the BIBO stability condition before tomorrow’s quiz. You can generate practice MCQs from the Week 3 notes in MCQ Studio.',
        createdAt: new Date(now - 1000 * 60 * 50).toISOString(),
        isAnnouncement: true,
        pinned: true,
      },
      {
        id: 'msg_5',
        courseId: 'course_gen102',
        senderName: 'Dr. Farhana Kabir',
        senderRole: 'faculty',
        text: 'প্রিয় শিক্ষার্থীরা, ২য় সপ্তাহের ভাষা আন্দোলনের লেকচার নোট আপলোড করা হয়েছে। অ্যাসাইনমেন্টে অবশ্যই প্রমিত বাংলা বানানরীতি অনুসরণ করবে।',
        createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
        isAnnouncement: true,
        pinned: true,
      },
    ],
    events: [
      {
        id: 'evt_cse301_quiz1',
        courseId: 'course_cse301',
        kind: 'quiz',
        title: 'Quiz 2: Gradient Descent & Regularization',
        startsAt: new Date(now + 1000 * 60 * 60 * 3).toISOString(),
        locationOrLink: 'Room UB-402 · 20 mins MCQ',
        syllabusNote: 'Covers Week 4 notes: MSE, Cross-Entropy, L1 vs L2 regularization.',
        createdBy: 'Dr. Ariful Rahman',
        createdAt: new Date(now - 1000 * 60 * 120).toISOString(),
      },
      {
        id: 'evt_cse301_class1',
        courseId: 'course_cse301',
        kind: 'class',
        title: 'Lecture 9: Neural Networks & Backpropagation',
        startsAt: new Date(now + 1000 * 60 * 60 * 24).toISOString(),
        locationOrLink: 'Seminar Hall 3B / Zoom',
        syllabusNote: 'Bring questions on chain-rule gradient flow.',
        createdBy: 'Dr. Ariful Rahman',
        createdAt: new Date(now - 1000 * 60 * 110).toISOString(),
      },
      {
        id: 'evt_eee204_quiz1',
        courseId: 'course_eee204',
        kind: 'quiz',
        title: 'Spot Quiz: BIBO Stability & Convolution',
        startsAt: new Date(now + 1000 * 60 * 60 * 18).toISOString(),
        locationOrLink: 'Engineering Block E-205',
        syllabusNote: 'Review Week 3 LTI impulse response integrals.',
        createdBy: 'Prof. Tasnim Jahan',
        createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
      },
      {
        id: 'evt_gen102_class1',
        courseId: 'course_gen102',
        kind: 'class',
        title: 'সেমিনার ক্লাস: প্রমিত বাংলা বানান ও রচনাশৈলী',
        startsAt: new Date(now + 1000 * 60 * 60 * 28).toISOString(),
        locationOrLink: 'কলা ভবন কক্ষ ৩০৪',
        syllabusNote: '২য় সপ্তাহের লেকচার নোট পড়ে আসতে হবে।',
        createdBy: 'Dr. Farhana Kabir',
        createdAt: new Date(now - 1000 * 60 * 80).toISOString(),
      },
    ],
  };
}

function loadStore(): AcademicStore {
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as AcademicStore;
      if (Array.isArray(parsed.courses) && Array.isArray(parsed.documents)) {
        if (!Array.isArray(parsed.events)) {
          parsed.events = createInitialStore().events;
        }
        if (!Array.isArray(parsed.users)) {
          parsed.users = [];
        }
        if (!Array.isArray(parsed.mcqSubmissions)) {
          parsed.mcqSubmissions = [];
        }
        return parsed;
      }
    } catch {
      // fall through to re-seed
    }
  }
  const initial = createInitialStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

const store: AcademicStore = loadStore();

function saveStore() {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

// Live SSE subscribers per course and global schedule alerts
const chatSubscribers = new Map<string, Set<Response>>();
const eventSubscribers = new Set<Response>();

function broadcastAcademicEvent(eventName: string, payload: unknown) {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of eventSubscribers) {
    res.write(serialized);
  }
}

function broadcastChatEvent(courseId: string, eventName: string, payload: unknown) {
  const subs = chatSubscribers.get(courseId);
  if (!subs) return;
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of subs) {
    res.write(serialized);
  }
}

function languageInstruction(lang: 'en' | 'bn' | 'bilingual'): string {
  if (lang === 'bn') {
    return 'Write all headings, explanations, options, and answers in natural, academically accurate standard Bengali (বাংলা). Keep technical terms/symbols in parentheses where helpful for university students.';
  }
  if (lang === 'bilingual') {
    return 'Respond bilingually: provide clear English academic phrasing followed seamlessly by natural Bengali (বাংলা) translation/explanation in each section so students fluent in either language master the concept.';
  }
  return 'Write all headings, explanations, options, and answers in clear, precise university-level English.';
}

function parseAiJson<T>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(stripped || '{}') as T;
}

function buildDocumentParts(docIds: string[]): { parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>; titles: string[] } {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  const titles: string[] = [];

  for (const docId of docIds) {
    const doc = store.documents.find((d) => d.id === docId);
    if (!doc) continue;
    const filePath = path.resolve(UPLOADS_DIR, doc.storageFile);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) continue;

    titles.push(doc.title);

    if (doc.kind === 'pdf') {
      const pdfBytes = fs.readFileSync(filePath);
      parts.push({
        text: `--- SOURCE DOCUMENT (PDF): "${doc.title}" (${doc.fileName}) ---`,
      });
      parts.push({
        inlineData: {
          mimeType: 'application/pdf',
          data: pdfBytes.toString('base64'),
        },
      });
    } else {
      const content = fs.readFileSync(filePath, 'utf8');
      parts.push({
        text: `--- SOURCE LECTURE NOTES: "${doc.title}" (${doc.fileName}) ---\n${content}`,
      });
    }
  }

  return { parts, titles };
}

function getGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return { status: 500, message: raw || 'Failed to reach Gemini API.' };
}

interface AuthenticatedRequest extends Request {
  authUser?: UserRecord;
}

function sanitizeUser(u: UserRecord) {
  const { passwordHash: _omit, ...safe } = u;
  return safe;
}

function getAuthenticatedUserFromToken(token: string | undefined, purpose: 'session' | 'ticket'): UserRecord | null {
  if (!token) return null;
  const payload = verifyToken(token, purpose);
  if (!payload) return null;
  const user = store.users.find((u) => u.id === payload.uid);
  if (!user || user.role !== payload.role) return null;
  return user;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const user = getAuthenticatedUserFromToken(token, 'session');
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireFaculty(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.role !== 'faculty') {
    res.status(403).json({ error: 'Faculty access required for this action.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Auth status (safe non-sensitive metadata for login/setup screen)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envFacultyCodeConfigured = Boolean(process.env.FACULTY_ACCESS_CODE?.trim());
    const hasFacultyAccount = store.users.some((u) => u.role === 'faculty');
    res.json({ hasFacultyAccount, envFacultyCodeConfigured });
  });

  // Register Student or Faculty account with strict role gate
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { email, password, fullName, academicId, department, contactNumber, role, facultyAccessCode } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof fullName === 'string' ? fullName.trim().slice(0, 80) : '';
    const cleanAcademicId = typeof academicId === 'string' ? academicId.trim().slice(0, 40) : '';
    const cleanDept = typeof department === 'string' ? department.trim().slice(0, 80) : 'General Studies';
    const cleanContact = typeof contactNumber === 'string' ? contactNumber.trim().slice(0, 32) : '';
    const targetRole: 'student' | 'faculty' = role === 'faculty' ? 'faculty' : 'student';

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({ error: 'Please provide a valid university email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (!cleanName || !cleanAcademicId) {
      res.status(400).json({ error: 'Full name and Student/Faculty ID are required.' });
      return;
    }
    if (store.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    if (targetRole === 'faculty') {
      const envCode = process.env.FACULTY_ACCESS_CODE?.trim() || '';
      const providedCode = typeof facultyAccessCode === 'string' ? facultyAccessCode.trim() : '';
      const hasFaculty = store.users.some((u) => u.role === 'faculty');

      if (envCode) {
        if (!providedCode || !timingSafeStringEqual(providedCode, envCode)) {
          res.status(403).json({ error: 'Invalid Faculty Access Code. Students cannot register as Faculty.' });
          return;
        }
      } else if (store.facultyInviteCodeHash || hasFaculty) {
        if (!providedCode || !store.facultyInviteCodeHash || !verifySecret(providedCode, store.facultyInviteCodeHash)) {
          res.status(403).json({ error: 'Invalid Faculty Access Code. Students cannot register as Faculty.' });
          return;
        }
      } else {
        // First-time Faculty bootstrap claim: sets and hashes the department Faculty Access Code
        if (providedCode.length < 6) {
          res.status(400).json({ error: 'Set a Faculty Access Code of at least 6 characters to protect Faculty registration.' });
          return;
        }
        store.facultyInviteCodeHash = hashSecret(providedCode);
      }
    }

    const newUser: UserRecord = {
      id: `usr_${crypto.randomUUID().slice(0, 10)}`,
      email: normalizedEmail,
      fullName: cleanName,
      role: targetRole,
      academicId: cleanAcademicId,
      department: cleanDept,
      contactNumber: cleanContact || undefined,
      teachingCourseIds: targetRole === 'faculty' ? [] : undefined,
      passwordHash: hashSecret(password),
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore();

    const token = signToken({
      uid: newUser.id,
      role: newUser.role,
      purpose: 'session',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  // Strict Role-Locked Login (Student cannot log in on Faculty portal, Faculty cannot log in on Student portal)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password, expectedRole } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const portalRole: 'student' | 'faculty' = expectedRole === 'faculty' ? 'faculty' : 'student';

    if (!normalizedEmail || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = store.users.find((u) => u.email === normalizedEmail);
    if (!user || !verifySecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.role !== portalRole) {
      res.status(403).json({
        error:
          user.role === 'student'
            ? 'This account is registered as a Student. Switch to the Student Portal to sign in.'
            : 'This account is registered as Faculty. Switch to the Faculty Portal to sign in.',
      });
      return;
    }

    const token = signToken({
      uid: user.id,
      role: user.role,
      purpose: 'session',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Update authenticated user's profile (contact number, department, name, and faculty teaching courses)
  app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const { fullName, department, contactNumber, teachingCourseIds } = req.body ?? {};

    if (typeof fullName === 'string' && fullName.trim()) {
      user.fullName = fullName.trim().slice(0, 80);
    }
    if (typeof department === 'string' && department.trim()) {
      user.department = department.trim().slice(0, 80);
    }
    if (typeof contactNumber === 'string') {
      user.contactNumber = contactNumber.trim().slice(0, 32) || undefined;
    }

    if (user.role === 'faculty' && Array.isArray(teachingCourseIds)) {
      const validIds = teachingCourseIds
        .filter((id): id is string => typeof id === 'string')
        .filter((id) => store.courses.some((c) => c.id === id));
      user.teachingCourseIds = Array.from(new Set(validIds));

      for (const course of store.courses) {
        if (user.teachingCourseIds.includes(course.id)) {
          course.facultyUserId = user.id;
          course.facultyName = user.fullName;
          course.facultyContact = user.contactNumber || '';
          course.facultyTitle = `Instructor, ${user.department}`;
        } else if (course.facultyUserId === user.id) {
          course.facultyUserId = undefined;
        }
      }
    } else if (user.role === 'faculty') {
      for (const course of store.courses) {
        if (course.facultyUserId === user.id || user.teachingCourseIds?.includes(course.id)) {
          course.facultyName = user.fullName;
          course.facultyContact = user.contactNumber || '';
        }
      }
    }

    saveStore();
    res.json({ user: sanitizeUser(user), courses: store.courses });
  });

  // Mint short-lived signed ticket (60s) for EventSource SSE streams & authenticated file viewing
  app.post('/api/auth/ticket', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const ticket = signToken({
      uid: req.authUser!.id,
      role: req.authUser!.role,
      purpose: 'ticket',
      exp: Date.now() + 1000 * 60,
    });
    res.json({ ticket });
  });

  // Workspace bootstrap (Authenticated; MCQ submissions scoped strictly by role)
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const visibleSubmissions =
      user.role === 'faculty'
        ? store.mcqSubmissions
        : store.mcqSubmissions.filter((s) => s.studentId === user.id);

    res.json({
      courses: store.courses,
      documents: store.documents.map(({ storageFile: _omit, ...rest }) => rest),
      summaries: store.summaries,
      mcqDecks: store.mcqDecks,
      mcqSubmissions: visibleSubmissions,
      events: store.events,
    });
  });

  // Real-time SSE stream for upcoming class/quiz notifications (Ticket Authenticated)
  app.get('/api/events/stream', (req: Request, res: Response) => {
    const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : undefined;
    if (!getAuthenticatedUserFromToken(ticket, 'ticket')) {
      res.status(401).json({ error: 'Authentication ticket required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    eventSubscribers.add(res);

    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      eventSubscribers.delete(res);
    });
  });

  // Faculty schedules upcoming class, quiz, or assignment (Server-Verified Faculty RBAC)
  app.post('/api/events', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const { courseId, kind, title, startsAt, locationOrLink, syllabusNote } = req.body ?? {};
    if (!courseId || !title || !startsAt) {
      res.status(400).json({ error: 'Course, title, and date/time are required.' });
      return;
    }

    const validKind = kind === 'class' || kind === 'assignment' ? kind : 'quiz';
    const record: AcademicEventRecord = {
      id: `evt_${crypto.randomUUID().slice(0, 8)}`,
      courseId: String(courseId),
      kind: validKind,
      title: String(title).trim().slice(0, 140),
      startsAt: new Date(startsAt).toISOString(),
      locationOrLink: String(locationOrLink || 'TBA').trim().slice(0, 120),
      syllabusNote: String(syllabusNote || '').trim().slice(0, 260),
      createdBy: req.authUser!.fullName,
      createdAt: new Date().toISOString(),
    };

    store.events.push(record);
    saveStore();
    broadcastAcademicEvent('event_created', record);
    res.status(201).json(record);
  });

  app.delete('/api/events/:id', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const idx = store.events.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Scheduled item not found.' });
      return;
    }
    const [removed] = store.events.splice(idx, 1);
    saveStore();
    broadcastAcademicEvent('event_deleted', { id: removed.id });
    res.json({ deleted: removed.id });
  });

  // Create course (Faculty Only — auto-assigns to faculty profile with contact number)
  app.post('/api/courses', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const { code, title, titleBn, facultyName, facultyContact, department, semester, description } = req.body ?? {};
    if (!code || !title) {
      res.status(400).json({ error: 'Course code and title are required.' });
      return;
    }
    const faculty = req.authUser!;
    const newCourse: CourseRecord = {
      id: `course_${crypto.randomUUID().slice(0, 8)}`,
      code: String(code).trim().slice(0, 24),
      title: String(title).trim().slice(0, 120),
      titleBn: String(titleBn || title).trim().slice(0, 140),
      facultyName: String(facultyName || faculty.fullName).trim().slice(0, 80),
      facultyTitle: `Instructor, ${String(department || faculty.department).trim().slice(0, 60)}`,
      facultyUserId: faculty.id,
      facultyContact: String(facultyContact ?? faculty.contactNumber ?? '').trim().slice(0, 32),
      department: String(department || faculty.department).trim().slice(0, 80),
      semester: String(semester || 'Fall 2026').trim().slice(0, 40),
      description: String(description || 'University course workspace.').trim().slice(0, 240),
    };
    store.courses.push(newCourse);
    faculty.teachingCourseIds = Array.from(new Set([...(faculty.teachingCourseIds ?? []), newCourse.id]));
    saveStore();
    res.status(201).json(newCourse);
  });

  // Upload PDF or text lecture notes (Authenticated, server sets uploader identity)
  app.post('/api/documents', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { courseId, title, fileName, mimeType, base64Data, textContent } = req.body ?? {};
    if (!courseId || !title) {
      res.status(400).json({ error: 'Course and document title are required.' });
      return;
    }
    const courseExists = store.courses.some((c) => c.id === courseId);
    if (!courseExists) {
      res.status(404).json({ error: 'Selected course does not exist.' });
      return;
    }

    const id = `doc_${crypto.randomUUID().slice(0, 8)}`;
    const isPdf = mimeType === 'application/pdf' || String(fileName || '').toLowerCase().endsWith('.pdf');
    let storageFile = '';
    let sizeBytes = 0;
    let previewText = '';

    if (isPdf) {
      if (!base64Data || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'PDF binary data is missing.' });
        return;
      }
      const cleanedBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.length > 16 * 1024 * 1024) {
        res.status(413).json({ error: 'PDF exceeds the 15 MB upload limit.' });
        return;
      }
      storageFile = `${id}.pdf`;
      const destPath = path.resolve(UPLOADS_DIR, storageFile);
      if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file destination.' });
        return;
      }
      fs.writeFileSync(destPath, buffer);
      sizeBytes = buffer.length;
      previewText = `PDF Lecture Document (${Math.max(1, Math.round(sizeBytes / 1024))} KB) — Ready for Gemini multimodal PDF Q&A, summarization, and MCQ generation.`;
    } else {
      const rawText = typeof textContent === 'string' && textContent.trim().length > 0
        ? textContent.trim()
        : typeof base64Data === 'string'
          ? Buffer.from(base64Data.includes(',') ? base64Data.split(',')[1] : base64Data, 'base64').toString('utf8')
          : '';
      if (!rawText.trim()) {
        res.status(400).json({ error: 'Please upload a valid PDF/text file or paste lecture notes.' });
        return;
      }
      storageFile = `${id}.txt`;
      const destPath = path.resolve(UPLOADS_DIR, storageFile);
      if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file destination.' });
        return;
      }
      fs.writeFileSync(destPath, rawText, 'utf8');
      sizeBytes = Buffer.byteLength(rawText, 'utf8');
      previewText = rawText.slice(0, 260);
    }

    const record: DocumentRecord = {
      id,
      courseId,
      ownerId: req.authUser!.id,
      title: String(title).trim().slice(0, 140),
      fileName: String(fileName || (isPdf ? `${id}.pdf` : `${id}.txt`)).trim().slice(0, 120),
      kind: isPdf ? 'pdf' : 'notes',
      mimeType: isPdf ? 'application/pdf' : 'text/plain',
      sizeBytes,
      uploadedBy: req.authUser!.fullName,
      uploadedRole: req.authUser!.role,
      createdAt: new Date().toISOString(),
      previewText,
      storageFile,
    };

    store.documents.unshift(record);
    saveStore();
    const { storageFile: _omit, ...clientRecord } = record;
    res.status(201).json(clientRecord);
  });

  // View raw uploaded file (Authenticated via Bearer header or signed ticket)
  app.get('/api/documents/:id/raw', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : undefined;
    const user =
      getAuthenticatedUserFromToken(bearer, 'session') ||
      getAuthenticatedUserFromToken(ticket, 'ticket');
    if (!user) {
      res.status(401).json({ error: 'Authentication required to view documents.' });
      return;
    }

    const doc = store.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const filePath = path.resolve(UPLOADS_DIR, doc.storageFile);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Stored file missing on server.' });
      return;
    }
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName.replace(/["\r\n]/g, '')}"`);
    fs.createReadStream(filePath).pipe(res);
  });

  // Delete document (Owner or Faculty only)
  app.delete('/api/documents/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const idx = store.documents.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const target = store.documents[idx];
    if (target.ownerId !== req.authUser!.id && req.authUser!.role !== 'faculty') {
      res.status(403).json({ error: 'Only the uploader or course faculty can remove this material.' });
      return;
    }

    const [removed] = store.documents.splice(idx, 1);
    const filePath = path.resolve(UPLOADS_DIR, removed.storageFile);
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    saveStore();
    res.json({ deleted: removed.id });
  });

  // Summarize lecture notes or uploaded PDF (Authenticated)
  app.post('/api/ai/summarize', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { courseId, documentId, rawText, language = 'en', depth = 'detailed' } = req.body ?? {};
      const lang = language === 'bn' || language === 'bilingual' ? language : 'en';
      const depthMode = depth === 'concise' || depth === 'exam-prep' ? depth : 'detailed';

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      let sourceTitle = 'Pasted Lecture Notes';

      if (documentId) {
        const built = buildDocumentParts([documentId]);
        if (built.parts.length === 0) {
          res.status(404).json({ error: 'Selected document could not be loaded.' });
          return;
        }
        parts.push(...built.parts);
        sourceTitle = built.titles[0];
      } else if (typeof rawText === 'string' && rawText.trim().length > 20) {
        parts.push({ text: `--- LECTURE NOTES ---\n${rawText.trim()}` });
        sourceTitle = rawText.trim().split('\n')[0].slice(0, 60) || 'Pasted Lecture Notes';
      } else {
        res.status(400).json({ error: 'Select a course document or paste at least 20 characters of lecture notes.' });
        return;
      }

      const depthPrompt =
        depthMode === 'concise'
          ? 'Keep the summary crisp, high-signal, and ideal for a 3-minute pre-lecture review.'
          : depthMode === 'exam-prep'
            ? 'Optimize for university midterm/final exam preparation: highlight definitions, edge cases, derivations, and likely exam questions.'
            : 'Provide a thorough, well-structured academic breakdown covering all major sections and examples.';

      parts.push({
        text: `Summarize the academic material above. ${depthPrompt} ${languageInstruction(lang)}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You are a rigorous university academic assistant fluent in both English and Bengali (বাংলা). Extract accurate concepts strictly from the provided lecture material without inventing unsupported claims.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Clear academic title for the summary.' },
              overview: { type: Type.STRING, description: '2-4 sentence executive overview of the lecture.' },
              keyConcepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                },
                description: '4 to 8 core concepts and definitions.',
              },
              formulasOrFacts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 6 key equations, dates, theorems, or rules.',
              },
              examTakeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 actionable exam preparation takeaways.',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
        SummaryRecord,
        'id' | 'courseId' | 'sourceTitle' | 'language' | 'depth' | 'createdAt'
      >;

      const summary: SummaryRecord = {
        id: `sum_${crypto.randomUUID().slice(0, 8)}`,
        courseId: String(courseId || 'course_cse301'),
        sourceTitle,
        language: lang,
        depth: depthMode,
        title: parsed.title || `${sourceTitle} — Summary`,
        overview: parsed.overview || '',
        keyConcepts: Array.isArray(parsed.keyConcepts) ? parsed.keyConcepts : [],
        formulasOrFacts: Array.isArray(parsed.formulasOrFacts) ? parsed.formulasOrFacts : [],
        examTakeaways: Array.isArray(parsed.examTakeaways) ? parsed.examTakeaways : [],
        createdAt: new Date().toISOString(),
      };

      store.summaries.unshift(summary);
      saveStore();
      res.status(201).json(summary);
    } catch (err) {
      const { status, message } = getGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Generate MCQs (Faculty Only)
  app.post('/api/ai/mcq', requireAuth, requireFaculty, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        courseId,
        documentId,
        rawText,
        count = 5,
        difficulty = 'intermediate',
        language = 'en',
        topicFocus = '',
      } = req.body ?? {};

      const lang = language === 'bn' || language === 'bilingual' ? language : 'en';
      const diff = difficulty === 'foundation' || difficulty === 'advanced' ? difficulty : 'intermediate';
      const numQuestions = Math.min(12, Math.max(3, Number(count) || 5));

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      let sourceTitle = 'Custom Lecture Notes';

      if (documentId) {
        const built = buildDocumentParts([documentId]);
        if (built.parts.length === 0) {
          res.status(404).json({ error: 'Selected document could not be loaded.' });
          return;
        }
        parts.push(...built.parts);
        sourceTitle = built.titles[0];
      } else if (typeof rawText === 'string' && rawText.trim().length > 20) {
        parts.push({ text: `--- LECTURE NOTES ---\n${rawText.trim()}` });
        sourceTitle = rawText.trim().split('\n')[0].slice(0, 60) || 'Custom Lecture Notes';
      } else {
        res.status(400).json({ error: 'Select a course document or paste lecture notes to generate MCQs.' });
        return;
      }

      const focusClause = topicFocus ? `Focus especially on: "${String(topicFocus).trim()}".` : '';

      parts.push({
        text: `Generate exactly ${numQuestions} multiple-choice questions at "${diff}" university difficulty based strictly on the provided material. ${focusClause} Every question must have exactly 4 distinct options, one unambiguously correct answer (correctIndex 0-3), and a clear explanation of why the correct option is right. ${languageInstruction(lang)}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You are a university exam author fluent in English and Bengali (বাংলা). Craft unambiguous, conceptual MCQs grounded in the provided lecture content.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    conceptTag: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseAiJson<{
        title?: string;
        questions?: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          conceptTag: string;
        }>;
      }>(response.text);

      const cleanQuestions = (Array.isArray(parsed.questions) ? parsed.questions : [])
        .filter((q) => typeof q?.question === 'string' && q.question.trim().length > 0 && Array.isArray(q.options) && q.options.length >= 2)
        .map((q, idx) => {
          const opts = q.options.slice(0, 4).map((o) => String(o || '').trim());
          while (opts.length < 4) opts.push(`Option ${opts.length + 1}`);
          const safeIndex = Math.min(opts.length - 1, Math.max(0, Number(q.correctIndex) || 0));
          return {
            id: `q_${idx + 1}_${crypto.randomUUID().slice(0, 4)}`,
            question: q.question.trim(),
            options: opts,
            correctIndex: safeIndex,
            explanation: String(q.explanation || '').trim(),
            conceptTag: String(q.conceptTag || 'Core Concept').trim(),
          };
        });

      if (cleanQuestions.length === 0) {
        res.status(502).json({ error: 'The AI returned an empty quiz. Try pasting slightly more detailed notes or building a manual quiz.' });
        return;
      }

      const deck: McqDeckRecord = {
        id: `mcq_${crypto.randomUUID().slice(0, 8)}`,
        courseId: String(courseId || 'course_cse301'),
        sourceTitle,
        language: lang,
        difficulty: diff,
        title: parsed.title?.trim() || `${sourceTitle} — Practice Quiz`,
        questions: cleanQuestions,
        createdAt: new Date().toISOString(),
      };

      store.mcqDecks.unshift(deck);
      saveStore();
      res.status(201).json(deck);
    } catch (err) {
      const { status, message } = getGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Create Manual / Custom MCQ Quiz Deck (Faculty Only)
  app.post('/api/mcq/decks', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const { courseId, title, difficulty = 'intermediate', language = 'en', questions } = req.body ?? {};
    if (!courseId || !title || !String(title).trim()) {
      res.status(400).json({ error: 'Course and quiz title are required.' });
      return;
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'Add at least one MCQ question with 4 options.' });
      return;
    }

    const sanitizedQuestions = questions
      .slice(0, 25)
      .filter((q) => typeof q?.question === 'string' && q.question.trim() && Array.isArray(q.options) && q.options.filter((o: unknown) => typeof o === 'string' && o.trim()).length >= 2)
      .map((q, idx) => {
        const opts = (q.options as string[]).slice(0, 4).map((o) => String(o || '').trim());
        while (opts.length < 4) opts.push(`Option ${opts.length + 1}`);
        const correctIdx = Math.min(3, Math.max(0, Number(q.correctIndex) || 0));
        return {
          id: `q_m_${idx + 1}_${crypto.randomUUID().slice(0, 4)}`,
          question: String(q.question).trim().slice(0, 400),
          options: opts,
          correctIndex: correctIdx,
          explanation: String(q.explanation || '').trim().slice(0, 500),
          conceptTag: String(q.conceptTag || 'Course Topic').trim().slice(0, 60),
        };
      });

    if (sanitizedQuestions.length === 0) {
      res.status(400).json({ error: 'Each question needs a prompt and valid options.' });
      return;
    }

    const lang = language === 'bn' || language === 'bilingual' ? language : 'en';
    const diff = difficulty === 'foundation' || difficulty === 'advanced' ? difficulty : 'intermediate';

    const deck: McqDeckRecord = {
      id: `mcq_${crypto.randomUUID().slice(0, 8)}`,
      courseId: String(courseId),
      sourceTitle: `Authored by ${req.authUser!.fullName}`,
      language: lang,
      difficulty: diff,
      title: String(title).trim().slice(0, 140),
      questions: sanitizedQuestions,
      createdAt: new Date().toISOString(),
    };

    store.mcqDecks.unshift(deck);
    saveStore();
    res.status(201).json(deck);
  });

  // Submit MCQ Quiz Answers (Authenticated; score computed strictly on the server)
  app.post('/api/mcq/submissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { deckId, courseId, answers } = req.body ?? {};
    if (!deckId || typeof deckId !== 'string') {
      res.status(400).json({ error: 'Quiz deck ID is required.' });
      return;
    }
    const deck = store.mcqDecks.find((d) => d.id === deckId);
    if (!deck) {
      res.status(404).json({ error: 'Quiz deck not found.' });
      return;
    }
    if (typeof courseId === 'string' && courseId && deck.courseId !== courseId) {
      res.status(400).json({ error: 'This quiz does not belong to the selected course.' });
      return;
    }

    const sanitizedAnswers: Record<string, number> = {};
    let score = 0;
    for (const q of deck.questions) {
      const picked = answers && typeof answers === 'object' ? (answers as Record<string, unknown>)[q.id] : undefined;
      if (typeof picked === 'number' && Number.isInteger(picked) && picked >= 0 && picked < q.options.length) {
        sanitizedAnswers[q.id] = picked;
        if (picked === q.correctIndex) {
          score += 1;
        }
      }
    }

    const user = req.authUser!;
    const submission: McqSubmissionRecord = {
      id: `sub_${crypto.randomUUID().slice(0, 10)}`,
      deckId: deck.id,
      deckTitle: deck.title,
      courseId: deck.courseId,
      studentId: user.id,
      studentName: user.fullName,
      studentAcademicId: user.academicId,
      studentRole: user.role,
      answers: sanitizedAnswers,
      score,
      total: deck.questions.length,
      submittedAt: new Date().toISOString(),
    };

    store.mcqSubmissions.unshift(submission);
    saveStore();
    res.status(201).json(submission);
  });

  // List MCQ Quiz Submissions (Faculty sees all for course; Students see only their own)
  app.get('/api/mcq/submissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
    const deckId = typeof req.query.deckId === 'string' ? req.query.deckId : undefined;

    const results = store.mcqSubmissions.filter((s) => {
      if (user.role !== 'faculty' && s.studentId !== user.id) return false;
      if (courseId && s.courseId !== courseId) return false;
      if (deckId && s.deckId !== deckId) return false;
      return true;
    });

    res.json({ submissions: results });
  });

  // Faculty inspects & leaves feedback remark on a student's MCQ submission (Faculty Only)
  app.patch('/api/mcq/submissions/:id/review', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const submission = store.mcqSubmissions.find((s) => s.id === req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }

    const { facultyRemark } = req.body ?? {};
    submission.facultyRemark = typeof facultyRemark === 'string' ? facultyRemark.trim().slice(0, 500) : '';
    submission.reviewedBy = req.authUser!.fullName;
    submission.reviewedAt = new Date().toISOString();

    saveStore();
    res.json(submission);
  });

  // Answer questions from uploaded PDFs / documents (Authenticated)
  app.post('/api/ai/qa', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { documentIds = [], question, language = 'en', history = [] } = req.body ?? {};
      if (!Array.isArray(documentIds) || documentIds.length === 0) {
        res.status(400).json({ error: 'Please select at least one uploaded PDF or lecture document.' });
        return;
      }
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      const lang = language === 'bn' || language === 'bilingual' ? language : 'en';
      const built = buildDocumentParts(documentIds);
      if (built.parts.length === 0) {
        res.status(404).json({ error: 'Selected documents could not be found.' });
        return;
      }

      const historyText = Array.isArray(history) && history.length > 0
        ? `\nPrior conversation context:\n${history
            .slice(-4)
            .map((h: { role: string; text: string }) => `${h.role === 'user' ? 'Student' : 'Assistant'}: ${h.text}`)
            .join('\n')}\n`
        : '';

      built.parts.push({
        text: `${historyText}\nStudent Question: ${question.trim()}\n\nAnswer strictly using the uploaded documents above. Cite exact document names and page/section references. If the documents do not contain enough information to answer part of the question, explicitly say so rather than guessing. ${languageInstruction(lang)}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts: built.parts },
        config: {
          systemInstruction:
            'You are a university academic research tutor fluent in English and Bengali (বাংলা). Ground every answer in the uploaded PDFs and lecture notes, providing transparent citations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING, description: 'Clear, structured answer grounded in the documents.' },
              citations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sourceTitle: { type: Type.STRING },
                    sectionOrPage: { type: Type.STRING },
                    excerpt: { type: Type.STRING },
                  },
                },
              },
              confidenceNote: {
                type: Type.STRING,
                description: 'Brief note stating whether the answer was directly found in the uploaded sources.',
              },
              followUpQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 natural follow-up study questions.',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        answer: parsed.answer || '',
        citations: Array.isArray(parsed.citations) ? parsed.citations : [],
        confidenceNote: parsed.confidenceNote || '',
        followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
      });
    } catch (err) {
      const { status, message } = getGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Faculty AI-assisted reply drafting from course materials (Faculty Only)
  app.post('/api/ai/faculty-assist', requireAuth, requireFaculty, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { courseId, studentQuestion, language = 'bilingual' } = req.body ?? {};
      if (!studentQuestion || typeof studentQuestion !== 'string') {
        res.status(400).json({ error: 'Student question text is required.' });
        return;
      }
      const lang = language === 'bn' || language === 'en' ? language : 'bilingual';
      const courseDocs = store.documents.filter((d) => d.courseId === courseId).slice(0, 3);
      const built = buildDocumentParts(courseDocs.map((d) => d.id));

      built.parts.push({
        text: `A university student asked this question in course office-hours chat:\n"${studentQuestion.trim()}"\n\nDraft a warm, authoritative, pedagogically clear reply as the course instructor, referencing the course materials if relevant. Keep it concise (3-6 sentences). ${languageInstruction(lang)}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts: built.parts },
      });

      res.json({ draft: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = getGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Chat history per course (Authenticated)
  app.get('/api/chat/:courseId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const courseMessages = store.messages.filter((m) => m.courseId === req.params.courseId);
    res.json({ messages: courseMessages });
  });

  // Real-time SSE stream for Faculty-Student Chat (Ticket Authenticated)
  app.get('/api/chat/stream/:courseId', (req: Request, res: Response) => {
    const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : undefined;
    if (!getAuthenticatedUserFromToken(ticket, 'ticket')) {
      res.status(401).json({ error: 'Authentication ticket required.' });
      return;
    }

    const courseId = String(req.params.courseId);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ courseId })}\n\n`);

    if (!chatSubscribers.has(courseId)) {
      chatSubscribers.set(courseId, new Set());
    }
    chatSubscribers.get(courseId)!.add(res);

    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      chatSubscribers.get(courseId)?.delete(res);
    });
  });

  // Post chat message (Authenticated; identity and role strictly derived from session token)
  app.post('/api/chat/:courseId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const courseId = String(req.params.courseId);
    const {
      text,
      isAnnouncement,
      replyToId,
      replyToPreview,
      attachmentTitle,
      attachmentType,
      attachmentId,
    } = req.body ?? {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const sender = req.authUser!;
    const msg: ChatMessageRecord = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      courseId,
      senderId: sender.id,
      senderName: sender.fullName,
      senderRole: sender.role,
      text: text.trim().slice(0, 4000),
      createdAt: new Date().toISOString(),
      isAnnouncement: sender.role === 'faculty' && Boolean(isAnnouncement),
      pinned: sender.role === 'faculty' && Boolean(isAnnouncement),
      endorsedByFaculty: false,
      replyToId: replyToId ? String(replyToId) : undefined,
      replyToPreview: replyToPreview ? String(replyToPreview).slice(0, 90) : undefined,
      attachmentTitle: attachmentTitle ? String(attachmentTitle).slice(0, 140) : undefined,
      attachmentType:
        attachmentType === 'document' || attachmentType === 'summary' || attachmentType === 'mcq'
          ? attachmentType
          : undefined,
      attachmentId: attachmentId ? String(attachmentId) : undefined,
    };

    store.messages.push(msg);
    saveStore();
    broadcastChatEvent(courseId, 'message', msg);
    res.status(201).json(msg);
  });

  // Pin or endorse a chat message (Server-Verified Faculty Only)
  app.patch('/api/chat/:courseId/:messageId', requireAuth, requireFaculty, (req: AuthenticatedRequest, res: Response) => {
    const { courseId, messageId } = req.params;
    const { pinned, endorsedByFaculty } = req.body ?? {};

    const target = store.messages.find((m) => m.id === messageId && m.courseId === courseId);
    if (!target) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }

    if (typeof pinned === 'boolean') target.pinned = pinned;
    if (typeof endorsedByFaculty === 'boolean') target.endorsedByFaculty = endorsedByFaculty;

    saveStore();
    broadcastChatEvent(String(courseId), 'update', target);
    res.json(target);
  });

  // Vite or static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VidyaDesk academic server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
