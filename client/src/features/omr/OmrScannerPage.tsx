import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  KeyRound,
  Printer,
  RefreshCw,
  ScanLine,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { Badge } from '../../components/ui/Badge';

interface AnswerKeySet {
  setCode: string;
  answers: Record<string, string>;
  bonusQuestions?: number[];
}

interface OmrAnswerKey {
  id: string;
  name: string;
  examScheduleId?: string | null;
  templateId: string;
  totalQuestions: number;
  correctMarks: string | number;
  negativeMarks: string | number;
  setsJson: AnswerKeySet[];
  _count?: { evaluations: number };
}

interface ExamItem {
  id: string;
  name: string;
  semesterNumber: number;
  schedules: Array<{
    id: string;
    course: { code: string; title: string };
  }>;
}

interface ScannerDevice {
  id: string;
  name: string;
  type: string;
}

interface QuestionEval {
  questionNo: number;
  selectedOption: string | null;
  correctOption: string | null;
  status: 'CORRECT' | 'WRONG' | 'UNATTEMPTED' | 'AMBIGUOUS' | 'BONUS';
  marksAwarded: number;
  confidence: number;
}

interface OmrEvaluation {
  id: string;
  studentId?: string | null;
  studentName?: string | null;
  rollNumber: string;
  examCentreCode?: string | null;
  bookletCode?: string | null;
  detectedSet: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  ambiguousCount: number;
  totalScore: string | number;
  maxScore: string | number;
  percentage: string | number;
  overallConfidence: string | number;
  alignmentMethod: string;
  marksSynced: boolean;
  questionsJson: QuestionEval[];
  annotatedImageBase64: string;
  createdAt: string;
  answerKey?: { name: string };
}

export function OmrScannerPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'evaluate' | 'keys' | 'inspect'>('evaluate');

  // Exam & Hardware Scanner state
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [sheetFile, setSheetFile] = useState<File | null>(null);
  const [evalError, setEvalError] = useState('');

  // Answer Key Studio state
  const [keyName, setKeyName] = useState('');
  const [keyScheduleId, setKeyScheduleId] = useState('');
  const [correctMarks, setCorrectMarks] = useState(4);
  const [negativeMarks, setNegativeMarks] = useState(1);
  const [parsedSets, setParsedSets] = useState<AnswerKeySet[]>([]);
  const [parseStatus, setParseStatus] = useState('');

  // Visual Inspection state
  const [inspectedEval, setInspectedEval] = useState<OmrEvaluation | null>(null);
  const [qFilter, setQFilter] = useState<string>('ALL');

  const { data: exams } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ExamItem[] }>('/exams');
      return data.data;
    },
  });

  const examSchedules =
    exams?.flatMap((ex) =>
      ex.schedules.map((sch) => ({
        id: sch.id,
        label: `${ex.name} — ${sch.course.code} ${sch.course.title}`,
      }))
    ) ?? [];

  useEffect(() => {
    if (examSchedules.length > 0 && !selectedScheduleId) {
      setSelectedScheduleId(examSchedules[0].id);
    }
  }, [examSchedules, selectedScheduleId]);

  const { data: scannerData, refetch: refetchScanners } = useQuery({
    queryKey: ['omr-scanners'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: { devices: ScannerDevice[] } }>(
        '/omr/scanner/devices'
      );
      return data.data.devices;
    },
  });

  useEffect(() => {
    if (scannerData?.length && !selectedDeviceId) {
      setSelectedDeviceId(scannerData[0].id);
    }
  }, [scannerData, selectedDeviceId]);

  const { data: keys } = useQuery({
    queryKey: ['omr-keys'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: OmrAnswerKey[] }>('/omr/keys');
      return data.data;
    },
  });

  const { data: evaluations } = useQuery({
    queryKey: ['omr-evaluations'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: OmrEvaluation[] }>('/omr/evaluations');
      return data.data;
    },
  });

  const parseKeyMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const { data } = await apiClient.post('/omr/parse-key', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data as { sets: AnswerKeySet[]; totalQuestions: number; sourceType: string };
    },
    onSuccess: (res) => {
      setParsedSets(res.sets);
      setParseStatus(`Parsed ${res.sets.length} set(s) via ${res.sourceType}`);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to parse answer key';
      setParseStatus(msg);
    },
  });

  const saveKeyMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/omr/keys', {
        name: keyName,
        examScheduleId: keyScheduleId || undefined,
        templateId: 'aissee_125_5col',
        totalQuestions: 125,
        correctMarks,
        negativeMarks,
        sets: parsedSets,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['omr-keys'] });
      setKeyName('');
      setParsedSets([]);
      setParseStatus('Saved multi-set answer key & linked to exam!');
    },
  });

  const hardwareScanMutation = useMutation({
    mutationFn: async () => {
      setEvalError('');
      const { data } = await apiClient.post<{ data: OmrEvaluation }>('/omr/scanner/scan', {
        deviceId: selectedDeviceId || undefined,
        examScheduleId: selectedScheduleId || undefined,
      });
      return data.data;
    },
    onSuccess: (ev) => {
      queryClient.invalidateQueries({ queryKey: ['omr-evaluations'] });
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setInspectedEval(ev);
      setTab('inspect');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Hardware scan failed. Ensure scanner is connected and Python OMR Engine is running.';
      setEvalError(msg);
    },
  });

  const uploadEvaluateMutation = useMutation({
    mutationFn: async (fileToScan: File) => {
      setEvalError('');
      const form = new FormData();
      form.append('file', fileToScan);
      if (selectedScheduleId) form.append('examScheduleId', selectedScheduleId);
      const { data } = await apiClient.post<{ data: OmrEvaluation }>('/omr/evaluate', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: (ev) => {
      queryClient.invalidateQueries({ queryKey: ['omr-evaluations'] });
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setInspectedEval(ev);
      setSheetFile(null);
      setTab('inspect');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Evaluation failed. Ensure an Answer Key is saved and Python OMR Engine is running.';
      setEvalError(msg);
    },
  });

  const deleteKeyMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/omr/keys/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['omr-keys'] }),
  });

  const deleteEvalMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/omr/evaluations/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['omr-evaluations'] }),
  });

  const handleLoadSample125Key = () => {
    const opts = ['A', 'B', 'C', 'D'];
    const makeSet = (offset: number): Record<string, string> => {
      const ans: Record<string, string> = {};
      for (let i = 1; i <= 125; i++) {
        ans[String(i)] = opts[(i + offset) % 4];
      }
      return ans;
    };
    setKeyName('Mid-Term 125Q Multi-Set Key');
    setKeyScheduleId(selectedScheduleId);
    setParsedSets([
      { setCode: 'A', answers: makeSet(0), bonusQuestions: [] },
      { setCode: 'B', answers: makeSet(1), bonusQuestions: [] },
      { setCode: 'C', answers: makeSet(2), bonusQuestions: [] },
      { setCode: 'D', answers: makeSet(3), bonusQuestions: [] },
    ]);
    setParseStatus('Loaded 4-Set (A/B/C/D) 125-question template key');
  };

  const handleExportExcel = async () => {
    const res = await apiClient.get('/omr/evaluations/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omr-evaluations.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredQuestions = (inspectedEval?.questionsJson ?? []).filter(
    (q) => qFilter === 'ALL' || q.status === qFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI OMR Scanner & Auto-Grading</h1>
          <p className="text-sm text-slate-500">
            Select an exam, click Scan — automatically recognizes student Roll No, matches Booklet Set key, and syncs marks.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Export Results Excel
        </button>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'evaluate', label: '1-Click Scanner & Auto-Grade', icon: ScanLine },
          { key: 'keys', label: 'Multi-Set Answer Keys', icon: KeyRound },
          { key: 'inspect', label: 'Visual Sheet Inspection', icon: Eye },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${
                tab === t.key
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'evaluate' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Hardware Scanner & Automatic Evaluation
                </h3>
                <p className="text-xs text-slate-500">
                  Select the exam below. Roll Number, Student Identity, Booklet Set, and Marks are detected automatically.
                </p>
              </div>
              <Badge variant="info">Auto-Detect Roll No &amp; Set</Badge>
            </div>

            {evalError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {evalError}
              </div>
            )}

            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label className="text-xs font-semibold text-slate-700">
                  1. Select Exam &amp; Subject
                </label>
                <select
                  value={selectedScheduleId}
                  onChange={(e) => setSelectedScheduleId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Select Exam...</option>
                  {examSchedules.map((es) => (
                    <option key={es.id} value={es.id}>
                      {es.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-4">
                <label className="text-xs font-semibold text-slate-700">
                  2. Connected Scanner Device
                </label>
                <div className="mt-1 flex gap-1.5">
                  <select
                    value={selectedDeviceId}
                    onChange={(e) => setSelectedDeviceId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    {scannerData?.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => refetchScanners()}
                    title="Refresh Scanners"
                    className="rounded-lg border border-slate-200 px-2.5 text-slate-600 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-end lg:col-span-3">
                <button
                  type="button"
                  disabled={hardwareScanMutation.isPending}
                  onClick={() => hardwareScanMutation.mutate()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Printer className="h-4 w-4" />
                  {hardwareScanMutation.isPending
                    ? 'Scanning & Grading...'
                    : 'Scan & Auto-Grade'}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-500">
                  Or upload a pre-scanned sheet (JPG/PNG/PDF):
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setSheetFile(f);
                    if (f) uploadEvaluateMutation.mutate(f);
                  }}
                  className="text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                />
              </div>
              {uploadEvaluateMutation.isPending && (
                <span className="text-xs font-semibold text-[#2563EB]">
                  Processing {sheetFile?.name}...
                </span>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">Evaluated OMR Sheets</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Student (Recognized)</th>
                    <th className="px-4 py-2.5">Bubbled Roll No</th>
                    <th className="px-4 py-2.5">Auto Set</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Exam Marks</th>
                    <th className="px-4 py-2.5">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {evaluations?.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {ev.studentName ?? (
                          <span className="text-slate-400">Unmatched Roll No</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                        {ev.rollNumber}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant="info">Set {ev.detectedSet}</Badge>
                      </td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">
                        {Number(ev.totalScore)} / {Number(ev.maxScore)} ({Number(ev.percentage)}%)
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={ev.marksSynced ? 'success' : 'warning'}>
                          {ev.marksSynced ? 'Synced to ExamMark' : 'Pending Match'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedEval(ev);
                              setTab('inspect');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            <Eye className="h-3.5 w-3.5" /> Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Delete this OMR evaluation?')) {
                                deleteEvalMutation.mutate(ev.id);
                              }
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'keys' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Create / Parse Multi-Set Key</h3>
              <button
                type="button"
                onClick={handleLoadSample125Key}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Load 125Q Sample Sets
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Answer Key Name</label>
              <input
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g. Semester Mid-Term 125Q Key"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Link to Exam &amp; Subject
              </label>
              <select
                value={keyScheduleId}
                onChange={(e) => setKeyScheduleId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Optional — Link to Exam...</option>
                {examSchedules.map((es) => (
                  <option key={es.id} value={es.id}>
                    {es.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Correct Marks (+)</label>
                <input
                  type="number"
                  value={correctMarks}
                  onChange={(e) => setCorrectMarks(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Negative Marks (-)</label>
                <input
                  type="number"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Upload Key File (CSV, XLSX, JSON, PDF, or Image)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" /> Parse Key File
                  <input
                    type="file"
                    className="hidden"
                    accept=".csv,.xlsx,.xls,.json,.pdf,image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) parseKeyMutation.mutate(f);
                    }}
                  />
                </label>
                {parseStatus && <span className="text-xs text-emerald-700">{parseStatus}</span>}
              </div>
            </div>

            {parsedSets.length > 0 && (
              <div className="rounded-xl bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-800">
                  Ready Sets:{' '}
                  {parsedSets
                    .map((s) => `Set ${s.setCode} (${Object.keys(s.answers).length}Q)`)
                    .join(' • ')}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!keyName || parsedSets.length === 0 || saveKeyMutation.isPending}
              onClick={() => saveKeyMutation.mutate()}
              className="w-full rounded-lg bg-[#10B981] py-2.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {saveKeyMutation.isPending ? 'Saving...' : 'Save Multi-Set Answer Key'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Saved Answer Keys</h3>
            <div className="mt-3 space-y-3">
              {keys?.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{k.name}</p>
                    <p className="text-xs text-slate-500">
                      {k.totalQuestions}Q • +{Number(k.correctMarks)} / -{Number(k.negativeMarks)} •{' '}
                      {k.setsJson.length} Sets
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> {k._count?.evaluations ?? 0} Scanned
                    </Badge>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete answer key ${k.name}?`)) {
                          deleteKeyMutation.mutate(k.id);
                        }
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'inspect' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          {!inspectedEval ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Scan or select an evaluated sheet to inspect bubble overlays and question-by-question marks.
            </p>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h3 className="text-sm font-bold text-slate-900">
                  {inspectedEval.studentName ?? 'Student'} — Roll {inspectedEval.rollNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Set {inspectedEval.detectedSet} • {inspectedEval.alignmentMethod} • Green = Correct, Red = Wrong
                </p>
                <img
                  src={inspectedEval.annotatedImageBase64}
                  alt="Annotated OMR Sheet"
                  className="mt-3 w-full rounded-xl border border-slate-200 shadow-sm"
                />
              </div>

              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Question-by-Question Breakdown ({inspectedEval.totalQuestions}Q)
                  </h3>
                  <div className="flex gap-1.5">
                    {['ALL', 'CORRECT', 'WRONG', 'AMBIGUOUS', 'UNATTEMPTED'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setQFilter(st)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                          qFilter === st
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 max-h-[600px] overflow-y-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Q#</th>
                        <th className="px-3 py-2">Marked</th>
                        <th className="px-3 py-2">Key</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredQuestions.map((q) => (
                        <tr key={q.questionNo}>
                          <td className="px-3 py-2 font-mono font-semibold">{q.questionNo}</td>
                          <td className="px-3 py-2 font-bold">{q.selectedOption ?? '—'}</td>
                          <td className="px-3 py-2 font-bold text-emerald-700">
                            {q.correctOption ?? '—'}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              variant={
                                q.status === 'CORRECT'
                                  ? 'success'
                                  : q.status === 'WRONG'
                                  ? 'danger'
                                  : q.status === 'AMBIGUOUS'
                                  ? 'warning'
                                  : 'neutral'
                              }
                            >
                              {q.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 font-semibold">{q.marksAwarded}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
