import React, { useState, useEffect } from 'react';
import InputPanel from './components/InputPanel';
import ResultPanel from './components/ResultPanel';
import BatchPanel from './components/BatchPanel';
import { CommentBankModal } from './components/CommentBankModal';
import { StudentData, CommentType, ConductGrade, GenerationStatus, ImportedStudent } from './types';
import { generateTeacherComment, generateCompactComment } from './services/geminiService';
import { BookOpen, Users, User, GraduationCap, Sparkles, Key, Eye, EyeOff, Save, Trash2, X, AlertCircle } from 'lucide-react';

const INITIAL_DATA: StudentData = {
  name: '',
  scores: '',
  commentType: CommentType.SUBJECT,
  conduct: ConductGrade.GOOD,
  strengths: [],
  weaknesses: []
};

function App() {
  const [data, setData] = useState<StudentData>(INITIAL_DATA);
  const [result, setResult] = useState<string>('');
  const [compactResult, setCompactResult] = useState<string>('');
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [mode, setMode] = useState<'individual' | 'batch'>('individual');
  const [showCommentBankModal, setShowCommentBankModal] = useState(false);
  const [currentClass, setCurrentClass] = useState(() => localStorage.getItem('current_class_name') || '');

  // Batch State
  const [batchList, setBatchList] = useState<ImportedStudent[]>(() => {
    const saved = localStorage.getItem('batch_students_list');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('batch_students_list', JSON.stringify(batchList));
  }, [batchList]);



  // API Key State
  const [showApiKeySettings, setShowApiKeySettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [hasSavedKey, setHasSavedKey] = useState(() => !!localStorage.getItem('gemini_api_key'));
  const [showPassword, setShowPassword] = useState(false);

  const handleSaveApiKey = () => {
    if (!apiKeyInput.trim()) {
      alert("Vui lòng nhập API Key trước khi lưu!");
      return;
    }
    localStorage.setItem('gemini_api_key', apiKeyInput.trim());
    setHasSavedKey(true);
    setShowApiKeySettings(false);
  };

  const handleDeleteApiKey = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa API Key đã lưu?")) {
      localStorage.removeItem('gemini_api_key');
      setApiKeyInput('');
      setHasSavedKey(false);
      setShowApiKeySettings(false);
    }
  };

  const handleGenerate = async (overrideData?: StudentData) => {
    const dataToUse = overrideData || data;
    setStatus('loading');
    setResult('');
    setCompactResult('');

    try {
      const generatedText = await generateTeacherComment(dataToUse, currentClass || '8/5');
      setResult(generatedText);
      setStatus('success');

      // Auto generate compact comment
      generateCompactComment(generatedText, dataToUse, currentClass || '8/5')
        .then(compactText => setCompactResult(compactText))
        .catch(err => setCompactResult(`Lỗi tạo bản rút gọn: ${err.message}`));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Đã xảy ra lỗi không xác định.");
      setStatus('error');
    }
  };

  const handleCompactGenerate = async () => {
    if (!result) return;
    setCompactResult('');

    try {
      const compactText = await generateCompactComment(result, data, currentClass || '8/5');
      setCompactResult(compactText);
    } catch (error) {
      setCompactResult("\n\n(Lỗi khi rút gọn: " + (error instanceof Error ? error.message : "Không rõ") + ")");
    }
  };

  const handleSelectBatchStudent = (student: ImportedStudent) => {
    const scoreParts = [];
    const txScores = [student.tx1, student.tx2, student.tx3, student.tx4]
      .map(x => x !== undefined && x !== null ? String(x).trim() : '')
      .filter(x => x !== '');

    if (txScores.length > 0) scoreParts.push(`TX: ${txScores.join(', ')}`);
    if (student.midScore) scoreParts.push(`GK: ${student.midScore}`);
    if (student.finalScore) scoreParts.push(`CK: ${student.finalScore}`);

    const txNums = txScores.map(parseFloat).filter(n => !isNaN(n));
    const gkNum = parseFloat(String(student.midScore || ''));
    const ckNum = parseFloat(String(student.finalScore || ''));

    if (txNums.length > 0 && !isNaN(gkNum) && !isNaN(ckNum)) {
      const txSum = txNums.reduce((sum, n) => sum + n, 0);
      const tbm = (txSum + gkNum * 2 + ckNum * 3) / (txNums.length + 5);
      scoreParts.push(`TBM: ${tbm.toFixed(1)}`);
    }

    setData({
      ...data,
      name: student.name,
      scores: scoreParts.join(' | ') || 'Chưa cập nhật',
    });

    setMode('individual');
  };

  // Dashboard calculations for Class Math
  const totalStudents = batchList.length;
  const tbmValues = batchList.map(s => {
    const scoreVal = s.finalScore || s.avgScore || '';
    const num = typeof scoreVal === 'string' ? parseFloat(scoreVal.replace(',', '.')) : parseFloat(scoreVal as any);
    return isNaN(num) ? null : num;
  }).filter((x): x is number => x !== null);

  const avgClassScore = tbmValues.length > 0
    ? (tbmValues.reduce((sum, val) => sum + val, 0) / tbmValues.length).toFixed(1)
    : 'N/A';

  const gioicount = tbmValues.filter(v => v >= 8.0).length;
  const khacount = tbmValues.filter(v => v >= 6.5 && v < 8.0).length;
  const tbcount = tbmValues.filter(v => v >= 5.0 && v < 6.5).length;
  const yeucount = tbmValues.filter(v => v < 5.0).length;

  return (
    <div className="min-h-screen font-sans selection:bg-fuchsia-200 selection:text-fuchsia-900 relative overflow-x-hidden pb-12">

      {/* Dynamic Aesthetic Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 -z-20"></div>

      {/* Floating Animated Blobs */}
      <div className="fixed top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob -z-10"></div>
      <div className="fixed top-0 -right-4 w-72 h-72 bg-yellow-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000 -z-10"></div>
      <div className="fixed -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000 -z-10"></div>

      {/* Navbar Header */}
      <header className="glass sticky top-0 z-40 border-b border-white/40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">

            {/* Brand Logo & Info */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-500 flex items-center justify-center shadow-lg text-white transform hover:rotate-6 transition-transform duration-300">
                <GraduationCap size={26} strokeWidth={2} />
              </div>
              <div className="text-center md:text-left">
                <h1 className="text-xl font-display font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-fuchsia-600 tracking-tight leading-none">
                  Sổ Nhận Xét
                </h1>
                <p className="text-[10px] text-slate-500 font-bold tracking-wider uppercase mt-1 flex items-center justify-center md:justify-start gap-1">
                  Lớp {currentClass || '...'} <Sparkles size={10} className="text-amber-500 fill-amber-400" /> THCS Thông Minh
                </p>
              </div>
            </div>

            {/* View Modes Toggle and API Key settings */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {/* Class Edit Input */}
              <div className="bg-white/80 border border-slate-200 rounded-2xl px-3 py-1.5 flex items-center gap-2 shadow-sm backdrop-blur-sm">
                <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Lớp</span>
                <input
                  type="text"
                  value={currentClass}
                  onChange={(e) => {
                    setCurrentClass(e.target.value);
                    localStorage.setItem('current_class_name', e.target.value);
                  }}
                  placeholder="Nhập tên lớp..."
                  className="w-20 bg-transparent border-none text-slate-800 text-xs font-bold focus:outline-none placeholder-slate-400 font-sans"
                />
              </div>

              <div className="bg-white/60 p-1 rounded-2xl flex items-center border border-white/50 shadow-inner backdrop-blur-sm">
                <button
                  onClick={() => setMode('individual')}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${mode === 'individual'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <User size={14} /> CÁ NHÂN
                </button>
                <button
                  onClick={() => setMode('batch')}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${mode === 'batch'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <Users size={14} />
                  CẢ LỚP
                  {batchList.length > 0 && <span className="ml-1.5 bg-white text-violet-600 text-[10px] px-2 py-0.5 rounded-full font-extrabold shadow-sm">{batchList.length}</span>}
                </button>
              </div>

              {/* API Key Settings Button */}
              <div className="relative">
                <button
                  onClick={() => setShowApiKeySettings(!showApiKeySettings)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all duration-300 backdrop-blur-sm ${showApiKeySettings
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white border-transparent shadow-md hover:shadow-lg'
                    : hasSavedKey
                      ? 'bg-white/80 text-emerald-600 border-emerald-200 hover:bg-emerald-50/50 shadow-sm'
                      : 'bg-white/80 text-amber-600 border-amber-200 hover:bg-amber-50/50 shadow-sm animate-pulse'
                    }`}
                  title="Cấu hình API Key"
                >
                  <Key size={14} className={hasSavedKey ? "" : "animate-bounce"} />
                  <span>
                    {hasSavedKey ? 'API Key: Đã lưu' : 'API Key: Chưa có'}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${hasSavedKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-ping'}`}></span>
                </button>

                {/* API Key Dropdown Popover */}
                {showApiKeySettings && (
                  <div className="absolute right-0 mt-3 w-80 bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-2xl rounded-3xl p-5 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 font-display">
                        <Key size={16} className="text-violet-600" />
                        Cài đặt Gemini API Key
                      </h3>
                      <button
                        onClick={() => setShowApiKeySettings(false)}
                        className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-full hover:bg-slate-100"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-500 mb-4 font-medium leading-relaxed">
                      Nhập API Key từ Google AI Studio để sử dụng tính năng tạo nhận xét bằng AI. Khóa được lưu bảo mật trong trình duyệt của bạn.
                    </p>

                    <div className="space-y-3">
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={apiKeyInput}
                          onChange={(e) => setApiKeyInput(e.target.value)}
                          placeholder="Nhập API Key (AIzaSy...)"
                          className="w-full pl-3 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveApiKey}
                          className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-sm transition-all hover:-translate-y-0.5"
                        >
                          <Save size={14} />
                          Lưu Khóa
                        </button>
                        {hasSavedKey && (
                          <button
                            onClick={handleDeleteApiKey}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold p-2.5 rounded-xl border border-rose-200 transition-all hover:bg-rose-100 hover:text-rose-700"
                            title="Xóa khóa đã lưu"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-6 relative z-10">
        {/* API Key Missing Alert Banner */}
        {!hasSavedKey && (
          <div className="mb-6 animate-in fade-in duration-300">
            <div className="bg-amber-50 border-2 border-amber-100 rounded-[2rem] p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0 shadow-inner">
                  <AlertCircle size={24} />
                </div>
                <div>
                  <h4 className="text-base font-bold text-amber-800 font-display">Chưa cấu hình Gemini API Key</h4>
                  <p className="text-xs text-amber-600 font-medium">Vui lòng thiết lập API Key cá nhân để bắt đầu tạo nhận xét học sinh bằng AI.</p>
                </div>
              </div>
              <button
                onClick={() => setShowApiKeySettings(true)}
                className="w-full md:w-auto bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-6 py-3 rounded-2xl shadow-sm transition-all hover:-translate-y-0.5"
              >
                Cấu hình ngay
              </button>
            </div>
          </div>
        )}

        {mode === 'individual' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Control Card */}
            <div className="lg:col-span-5 xl:col-span-4">
              <div className="bg-white/85 backdrop-blur-xl rounded-[2rem] p-5 shadow-card border border-white/50 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-rose-500"></div>
                <InputPanel
                  data={data}
                  onChange={setData}
                  onGenerate={handleGenerate}
                  isGenerating={status === 'loading'}
                  onOpenCommentBank={() => setShowCommentBankModal(true)}
                  currentClass={currentClass}
                  onChangeClass={(val) => { setCurrentClass(val); localStorage.setItem('current_class_name', val); }}
                />
              </div>
            </div>

            {/* Right Output Card */}
            <div className="lg:col-span-7 xl:col-span-8 min-h-[450px] lg:h-[calc(100vh-140px)] sticky top-20">
              <ResultPanel
                result={result}
                compactResult={compactResult}
                status={status}
                studentData={data}
                onRegenerate={() => handleGenerate()}
                onCompact={handleCompactGenerate}
                currentClass={currentClass}
              />
            </div>
          </div>
        ) : (
          <div className="w-full animate-in fade-in duration-500 space-y-6">

            {/* Analytics Dashboard Header */}
            {batchList.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white/70 backdrop-blur-xl p-5 rounded-3xl border border-white/50 shadow-md">

                {/* Card 1: Class Size */}
                <div className="bg-gradient-to-tr from-violet-600 to-indigo-600 p-4 rounded-2xl text-white shadow-sm relative overflow-hidden">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-100 block">Học sinh lớp</span>
                  <h4 className="text-3xl font-display font-extrabold mt-1">{totalStudents} HS</h4>
                  <p className="text-[9px] text-violet-200 mt-2 font-semibold">Tải lên thành công từ bảng điểm</p>
                </div>

                {/* Card 2: Math Average */}
                <div className="bg-gradient-to-tr from-emerald-500 to-teal-600 p-4 rounded-2xl text-white shadow-sm relative overflow-hidden">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-100 block">ĐTB Môn Toán</span>
                  <h4 className="text-3xl font-display font-extrabold mt-1">{avgClassScore} / 10</h4>
                  <p className="text-[9px] text-emerald-200 mt-2 font-semibold">Tính từ cột Cuối kỳ/TBM</p>
                </div>

                {/* Card 3 & 4: Distribution Graphic */}
                <div className="col-span-1 md:col-span-2 bg-slate-50/50 border border-slate-200/80 p-4 rounded-2xl flex flex-col justify-center">
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block mb-2">Biểu Đồ Học Lực</span>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <span className="text-violet-700">Giỏi: {gioicount} HS ({(totalStudents > 0 ? (gioicount / totalStudents * 100) : 0).toFixed(0)}%)</span>
                      <span className="text-emerald-700">Khá: {khacount} HS ({(totalStudents > 0 ? (khacount / totalStudents * 100) : 0).toFixed(0)}%)</span>
                      <span className="text-amber-700 font-semibold">TB: {tbcount} HS ({(totalStudents > 0 ? (tbcount / totalStudents * 100) : 0).toFixed(0)}%)</span>
                      <span className="text-rose-700">Yếu: {yeucount} HS ({(totalStudents > 0 ? (yeucount / totalStudents * 100) : 0).toFixed(0)}%)</span>
                    </div>

                    {/* Stacked Percentage Bar */}
                    <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden flex border border-slate-300/30">
                      {gioicount > 0 && <div style={{ width: `${(gioicount / totalStudents * 100)}%` }} className="bg-violet-500 h-full transition-all" title="Giỏi"></div>}
                      {khacount > 0 && <div style={{ width: `${(khacount / totalStudents * 100)}%` }} className="bg-emerald-500 h-full transition-all" title="Khá"></div>}
                      {tbcount > 0 && <div style={{ width: `${(tbcount / totalStudents * 100)}%` }} className="bg-amber-500 h-full transition-all" title="Trung bình"></div>}
                      {yeucount > 0 && <div style={{ width: `${(yeucount / totalStudents * 100)}%` }} className="bg-rose-500 h-full transition-all" title="Yếu"></div>}
                    </div>

                    <p className="text-[9px] text-slate-400 font-bold text-right italic">
                      * Phân loại: Giỏi (≥8.0) | Khá (6.5-7.9) | TB (5.0-6.4) | Yếu (&lt;5.0)
                    </p>
                  </div>
                </div>
              </div>
            )}

            <BatchPanel
              students={batchList}
              setStudents={setBatchList}
              onSelectStudent={handleSelectBatchStudent}
              onOpenCommentBank={() => setShowCommentBankModal(true)}
              currentClass={currentClass}
              onChangeClass={(val) => { setCurrentClass(val); localStorage.setItem('current_class_name', val); }}
            />
          </div>
        )}

      </main>
      
      <CommentBankModal 
        isOpen={showCommentBankModal}
        onClose={() => setShowCommentBankModal(false)}
      />
    </div>
  );
}

export default App;