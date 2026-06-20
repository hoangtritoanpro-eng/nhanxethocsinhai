import React, { useRef, useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { StudentData, CommentType, ConductGrade } from '../types';
import { STRENGTH_TAGS, WEAKNESS_TAGS, COMMENT_TYPES, CONDUCT_GRADES } from '../constants';
import { User, ClipboardList, Sparkles, AlertCircle, Upload, FileText, CheckCircle, XCircle, ChevronDown, Wand2, Plus, Calculator, Percent, Database } from 'lucide-react';

interface InputPanelProps {
  data: StudentData;
  onChange: (data: StudentData) => void;
  onGenerate: (data?: StudentData) => void;
  isGenerating: boolean;
  onOpenCommentBank: () => void;
  currentClass: string;
  onChangeClass: (val: string) => void;
}

interface ParsedStudent {
  id: string;
  fullName: string;
  scoreString: string;
}

interface FeedbackState {
  type: 'success' | 'error';
  text: string;
}

const InputPanel: React.FC<InputPanelProps> = ({ data, onChange, onGenerate, isGenerating, onOpenCommentBank, currentClass, onChangeClass }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importedStudents, setImportedStudents] = useState<ParsedStudent[]>([]);
  const [isManualMode, setIsManualMode] = useState(true);
  const [uploadFeedback, setUploadFeedback] = useState<FeedbackState | null>(null);

  // Local state for custom tag inputs
  const [customStrength, setCustomStrength] = useState('');
  const [customWeakness, setCustomWeakness] = useState('');

  // Local state for Math grade calculator (Circular 22)
  const [showCalculator, setShowCalculator] = useState(true);
  const [tx1, setTx1] = useState('');
  const [tx2, setTx2] = useState('');
  const [tx3, setTx3] = useState('');
  const [tx4, setTx4] = useState('');
  const [gk, setGk] = useState('');
  const [ck, setCk] = useState('');

  const updateField = <K extends keyof StudentData>(field: K, value: StudentData[K]) => {
    onChange({ ...data, [field]: value });
  };

  const toggleTag = (field: 'strengths' | 'weaknesses', tag: string) => {
    const currentTags = data[field];
    if (currentTags.includes(tag)) {
      updateField(field, currentTags.filter(t => t !== tag));
    } else {
      updateField(field, [...currentTags, tag]);
    }
  };

  const addCustomTag = (field: 'strengths' | 'weaknesses', value: string) => {
    if (!value.trim()) return;
    const cleanValue = value.trim();
    const currentTags = data[field];
    
    if (!currentTags.includes(cleanValue)) {
      updateField(field, [...currentTags, cleanValue]);
    }

    if (field === 'strengths') setCustomStrength('');
    else setCustomWeakness('');
  };

  // Automatically calculate TBM and sync with scores string in Manual Mode
  useEffect(() => {
    if (!isManualMode || !showCalculator) return;

    const txs = [tx1, tx2, tx3, tx4].map(x => x.trim().replace(',', '.')).filter(x => x !== '');
    const gkVal = gk.trim().replace(',', '.');
    const ckVal = ck.trim().replace(',', '.');

    const parts = [];
    if (txs.length > 0) parts.push(`TX: ${txs.join(', ')}`);
    if (gkVal !== '') parts.push(`GK: ${gkVal}`);
    if (ckVal !== '') parts.push(`CK: ${ckVal}`);

    const txNums = txs.map(parseFloat).filter(n => !isNaN(n));
    const gkNum = parseFloat(gkVal);
    const ckNum = parseFloat(ckVal);

    if (txNums.length > 0 && !isNaN(gkNum) && !isNaN(ckNum)) {
      const txSum = txNums.reduce((sum, n) => sum + n, 0);
      const tbm = (txSum + gkNum * 2 + ckNum * 3) / (txNums.length + 5);
      parts.push(`TBM: ${tbm.toFixed(1)}`);
    }

    if (parts.length > 0) {
      updateField('scores', parts.join(' | '));
    } else {
      updateField('scores', '');
    }
  }, [tx1, tx2, tx3, tx4, gk, ck, isManualMode, showCalculator]);

  // Synchronize calculator inputs when data.scores changes from external selection
  useEffect(() => {
    if (!data.scores) {
      setTx1(''); setTx2(''); setTx3(''); setTx4(''); setGk(''); setCk('');
      return;
    }
    
    // Check if the current calculator values already match to prevent loop
    const txs = [tx1, tx2, tx3, tx4].map(x => x.trim().replace(',', '.')).filter(x => x !== '');
    const gkVal = gk.trim().replace(',', '.');
    const ckVal = ck.trim().replace(',', '.');
    const parts = [];
    if (txs.length > 0) parts.push(`TX: ${txs.join(', ')}`);
    if (gkVal !== '') parts.push(`GK: ${gkVal}`);
    if (ckVal !== '') parts.push(`CK: ${ckVal}`);
    const txNums = txs.map(parseFloat).filter(n => !isNaN(n));
    const gkNum = parseFloat(gkVal);
    const ckNum = parseFloat(ckVal);
    if (txNums.length > 0 && !isNaN(gkNum) && !isNaN(ckNum)) {
      const tbm = (txNums.reduce((sum, n) => sum + n, 0) + gkNum * 2 + ckNum * 3) / (txNums.length + 5);
      parts.push(`TBM: ${tbm.toFixed(1)}`);
    }
    const currentFormatted = parts.join(' | ');
    if (currentFormatted === data.scores) return;

    // Parse the data.scores string
    const scoreParts = data.scores.split('|').map(p => p.trim());
    let txArr: string[] = [];
    let parsedGk = '';
    let parsedCk = '';

    scoreParts.forEach(part => {
      const cleanPart = part.trim();
      if (cleanPart.startsWith('TX:')) {
        txArr = cleanPart.replace('TX:', '').trim().split(',').map(v => v.trim());
      } else if (cleanPart.startsWith('GK:')) {
        parsedGk = cleanPart.replace('GK:', '').trim();
      } else if (cleanPart.startsWith('CK:')) {
        parsedCk = cleanPart.replace('CK:', '').trim();
      }
    });

    setTx1(txArr[0] || '');
    setTx2(txArr[1] || '');
    setTx3(txArr[2] || '');
    setTx4(txArr[3] || '');
    setGk(parsedGk);
    setCk(parsedCk);
  }, [data.scores]);

  const handleGenerateClick = () => {
    const currentData = { ...data };
    let hasUpdates = false;

    if (customStrength.trim()) {
      const val = customStrength.trim();
      if (!currentData.strengths.includes(val)) {
        currentData.strengths = [...currentData.strengths, val];
        hasUpdates = true;
      }
      setCustomStrength('');
    }

    if (customWeakness.trim()) {
      const val = customWeakness.trim();
      if (!currentData.weaknesses.includes(val)) {
        currentData.weaknesses = [...currentData.weaknesses, val];
        hasUpdates = true;
      }
      setCustomWeakness('');
    }

    if (hasUpdates) {
      onChange(currentData);
      onGenerate(currentData);
    } else {
      onGenerate();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFeedback(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const workbook = XLSX.read(buffer, { type: 'array' });
        
        if (workbook.SheetNames.length === 0) {
          setUploadFeedback({ type: 'error', text: "File Excel không chứa trang tính nào." });
          return;
        }

        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

        if (!jsonData || jsonData.length === 0) {
          setUploadFeedback({ type: 'error', text: "File Excel hoàn toàn trống." });
          return;
        }

        // Detect class name from first 5 rows
        let detectedClass = '';
        for (let r = 0; r < Math.min(jsonData.length, 5); r++) {
          const row = jsonData[r];
          if (!row) continue;
          for (let c = 0; c < row.length; c++) {
            const cellVal = row[c];
            if (cellVal !== undefined && cellVal !== null) {
              const cellStr = String(cellVal).trim();
              
              // Case 1: "Lớp" keyword and class code are in the same cell, e.g. "Lớp: 8/5"
              const match = cellStr.match(/lớp\s*[:\-\s]+([a-zA-Z0-9\/\-_]+)/i);
              if (match) {
                detectedClass = match[1].trim();
                break;
              }
              
              // Case 2: Cell is exactly "Lớp" or "Lớp:" or "Lớp học", and the class code is in the next cell
              if (/^lớp\s*:?$/i.test(cellStr) && c + 1 < row.length && row[c + 1] !== undefined && row[c + 1] !== null) {
                detectedClass = String(row[c + 1]).trim();
                const cleanMatch = detectedClass.match(/^(?:lớp\s*[:\-\s]*)?([a-zA-Z0-9\/\-_]+)/i);
                if (cleanMatch) {
                  detectedClass = cleanMatch[1].trim();
                }
                break;
              }
            }
          }
          if (detectedClass) break;
        }
        if (detectedClass) {
          const stripMatch = detectedClass.match(/^([a-zA-Z0-9\/]+)/);
          if (stripMatch) {
            detectedClass = stripMatch[1];
          }
          onChangeClass(detectedClass);
        }

        // Find header row or estimate
        let startRowIdx = 7; // standard VN sheet starts from row 8 (index 7)
        for (let i = 0; i < Math.min(jsonData.length, 15); i++) {
          const rowStr = JSON.stringify(jsonData[i]).toLowerCase();
          if (rowStr.includes('họ và tên') || rowStr.includes('họ tên') || rowStr.includes('stt')) {
            startRowIdx = i + 1;
            break;
          }
        }

        const dataRows = jsonData.slice(startRowIdx);

        const parsed: ParsedStudent[] = dataRows
          .map((row, index) => {
            if (!row || row[0] === undefined || row[0] === null || String(row[0]).trim() === '') return null;
            
            // Extract student names
            // VN formats: Col 1 STT, Col 2 Họ lót, Col 3 Tên. Or Col 1 STT, Col 2 Họ và Tên.
            let fullName = '';
            if (row[2] && String(row[2]).trim() !== '' && row[3]) {
              fullName = `${row[2]} ${row[3]}`.trim();
            } else if (row[1] && String(row[1]).trim() !== '') {
              fullName = String(row[1]).trim();
            }

            if (!fullName || fullName.toLowerCase().includes('lớp') || fullName.toLowerCase().includes('bảng điểm')) return null;

            // Extract scores
            // Typically: TX1, TX2, TX3, TX4 are cols 5,6,7,8 (index 5,6,7,8) or similar
            // Let's search row values that are numeric or match score types
            const txScores = [row[5], row[6], row[7], row[8]].filter(s => s !== undefined && s !== null && String(s).trim() !== '').join(', ');
            const gkScore = row[9];
            const ckScore = row[10];
            const tbmScore = row[11];

            const parts = [];
            if (txScores) parts.push(`TX: ${txScores}`);
            if (gkScore !== undefined && gkScore !== '') parts.push(`GK: ${gkScore}`);
            if (ckScore !== undefined && ckScore !== '') parts.push(`CK: ${ckScore}`);
            if (tbmScore !== undefined && tbmScore !== '') parts.push(`TBM: ${tbmScore}`);

            return {
              id: `student-${index}`,
              fullName,
              scoreString: parts.join(' | ')
            };
          })
          .filter((item): item is ParsedStudent => item !== null);

        if (parsed.length === 0) {
          setUploadFeedback({ type: 'error', text: "Không tìm thấy dữ liệu học sinh trong file." });
          return;
        }

        setImportedStudents(parsed);
        setIsManualMode(false);
        setUploadFeedback({ type: 'success', text: `Đã tải thành công danh sách ${parsed.length} học sinh.` });
        
        setTimeout(() => {
          setUploadFeedback(prev => prev?.type === 'success' ? null : prev);
        }, 4000);

        if (fileInputRef.current) fileInputRef.current.value = '';

      } catch (err) {
        console.error("Error parsing Excel:", err);
        setUploadFeedback({ type: 'error', text: "Định dạng file không được hỗ trợ hoặc bị lỗi." });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleStudentSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const student = importedStudents.find(s => s.id === selectedId);
    
    if (student) {
      onChange({
        ...data,
        name: student.fullName,
        scores: student.scoreString
      });
    } else if (selectedId === 'manual') {
      setIsManualMode(true);
      updateField('name', '');
      updateField('scores', '');
    }
  };

  return (
    <div className="space-y-6">
      {/* Student Info Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-dashed border-violet-100 pb-3">
          <h3 className="text-violet-800 font-display font-bold text-sm uppercase tracking-wider flex items-center gap-2">
            <User size={18} className="text-fuchsia-500 animate-pulse" /> Học Sinh Lớp {currentClass || '...'}
          </h3>
          <div className="flex items-center gap-2">
            <button 
              onClick={onOpenCommentBank}
              className="text-xs bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-850 hover:bg-slate-200 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all font-bold shadow-sm"
              title="Ngân hàng câu nhận xét mẫu"
            >
              <Database size={14} className="text-violet-500" /> Ngân hàng câu mẫu
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-md hover:shadow-emerald-200 hover:scale-[1.03] font-bold"
            >
              <Upload size={14} /> Nhập Bảng Điểm
            </button>
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".xlsx, .xls, .csv"
              className="hidden"
            />
          </div>
        </div>

        {/* Feedback Banner */}
        {uploadFeedback && (
          <div className={`text-xs px-4 py-3 rounded-xl flex items-start gap-2 border shadow-sm transition-all animate-in fade-in duration-300 ${
            uploadFeedback.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
              : 'bg-rose-50 text-rose-800 border-rose-100'
          }`}>
            {uploadFeedback.type === 'success' ? <CheckCircle size={16} className="mt-0.5 text-emerald-600 flex-shrink-0" /> : <XCircle size={16} className="mt-0.5 text-rose-600 flex-shrink-0" />}
            <span className="font-semibold">{uploadFeedback.text}</span>
          </div>
        )}
        
        <div className="space-y-4">
          <div>
            <label className="block text-slate-500 text-xs font-bold uppercase tracking-wider mb-1.5">Họ và tên học sinh</label>
            
            {!isManualMode ? (
              <div className="relative group">
                <select
                  onChange={handleStudentSelect}
                  value={importedStudents.find(s => s.fullName === data.name)?.id || ''}
                  className="w-full appearance-none bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-slate-800 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/5 transition-all font-bold text-base cursor-pointer"
                >
                  <option value="" disabled>
                    {importedStudents.length === 0 ? "Chưa có danh sách (Nhập tay bên dưới)" : `-- Chọn học sinh lớp ${currentClass || '...'} --`}
                  </option>
                  {importedStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.fullName}</option>
                  ))}
                  <option value="manual" className="font-bold text-violet-600 bg-violet-50">+ Chuyển sang Nhập Tay</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-slate-400 group-hover:text-violet-500 transition-colors">
                  <ChevronDown size={18} strokeWidth={2.5} />
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                 <input 
                  type="text" 
                  value={data.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Nhập tên học sinh..."
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/5 transition-all font-bold shadow-inner text-base"
                  autoFocus
                />
                {importedStudents.length > 0 && (
                  <button 
                    onClick={() => setIsManualMode(false)}
                    className="px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-violet-600 hover:bg-violet-50 hover:border-violet-200 transition-all"
                    title="Quay lại danh sách lớp"
                  >
                    <FileText size={18} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Calculator Tool (Circular 22) */}
          {isManualMode && (
            <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Calculator size={14} className="text-violet-500" /> Bảng điểm thành phần Toán {currentClass || '...'}
                </span>
                <button 
                  onClick={() => setShowCalculator(!showCalculator)}
                  className="text-[11px] text-violet-600 font-bold hover:underline"
                >
                  {showCalculator ? "Ẩn máy tính" : "Hiện máy tính"}
                </button>
              </div>

              {showCalculator && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">TX1</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={tx1}
                        onChange={(e) => setTx1(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">TX2</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={tx2}
                        onChange={(e) => setTx2(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">TX3</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={tx3}
                        onChange={(e) => setTx3(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">TX4</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={tx4}
                        onChange={(e) => setTx4(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-semibold font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Giữa Kỳ (GK x2)</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={gk}
                        onChange={(e) => setGk(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-bold font-mono text-violet-700"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Cuối Kỳ (CK x3)</span>
                      <input 
                        type="text" 
                        maxLength={4}
                        placeholder="--"
                        value={ck}
                        onChange={(e) => setCk(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg py-1.5 text-center text-sm font-bold font-mono text-fuchsia-700"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          
          <div>
            <label className="block text-slate-500 text-xs font-bold uppercase tracking-wider mb-1.5">Chuỗi điểm kết quả hiển thị</label>
            <input 
              type="text" 
              value={data.scores}
              onChange={(e) => updateField('scores', e.target.value)}
              placeholder="Ví dụ: TX: 8, 9 | GK: 8.5 | CK: 9.0 | TBM: 8.8"
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 focus:outline-none focus:border-violet-500 focus:bg-white transition-all placeholder-slate-400 font-mono text-xs font-bold shadow-inner"
            />
          </div>
        </div>
      </div>

      {/* Configuration Section */}
      <div className="space-y-3 pt-4 border-t border-dashed border-violet-100">
        <h3 className="text-violet-800 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
          <ClipboardList size={16} className="text-violet-500" /> Hồ Sơ Đánh Giá
        </h3>

        <div className="flex flex-wrap gap-1.5">
          {COMMENT_TYPES.map(type => (
            <button
              key={type}
              onClick={() => updateField('commentType', type)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-sm ${
                data.commentType === type 
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 border-transparent text-white shadow-md scale-[1.02]' 
                  : 'bg-white border-slate-200 text-slate-500 hover:border-violet-300 hover:text-violet-700'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 items-center">
          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Hạnh kiểm:</span>
          <div className="flex gap-1 justify-end">
            {CONDUCT_GRADES.map(grade => (
              <button
                key={grade}
                onClick={() => updateField('conduct', grade)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                  data.conduct === grade
                    ? 'bg-blue-600 border-transparent text-white shadow-sm font-bold'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                {grade}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tags Section */}
      <div className="space-y-4 pt-4 border-t border-dashed border-violet-100">
        
        {/* Strengths */}
        <div>
          <h4 className="text-emerald-700 text-xs font-bold mb-2 flex items-center gap-1.5">
            <Sparkles size={16} className="fill-emerald-100 text-emerald-500" /> Ưu điểm môn Toán
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {STRENGTH_TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag('strengths', tag)}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                  data.strengths.includes(tag)
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 border-transparent text-white font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-700'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
          {/* Manual Input for Strengths */}
          <div className="flex gap-1.5 mt-2 items-center">
            <input
              type="text"
              value={customStrength}
              onChange={(e) => setCustomStrength(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustomTag('strengths', customStrength)}
              placeholder="Nhập phẩm chất toán học khác..."
              className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all placeholder-slate-400"
            />
            <button
              onClick={() => addCustomTag('strengths', customStrength)}
              disabled={!customStrength.trim()}
              className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="Thêm"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* Weaknesses */}
        <div>
          <h4 className="text-rose-600 text-xs font-bold mb-2 flex items-center gap-1.5">
            <AlertCircle size={16} className="fill-rose-100 text-rose-500" /> Cần cải thiện
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {WEAKNESS_TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag('weaknesses', tag)}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                  data.weaknesses.includes(tag)
                    ? 'bg-gradient-to-r from-orange-400 to-rose-500 border-transparent text-white font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
          {/* Manual Input for Weaknesses */}
          <div className="flex gap-1.5 mt-2 items-center">
            <input
              type="text"
              value={customWeakness}
              onChange={(e) => setCustomWeakness(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustomTag('weaknesses', customWeakness)}
              placeholder="Nhập điểm cần khắc phục khác..."
              className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:outline-none focus:border-rose-500 focus:bg-white transition-all placeholder-slate-400"
            />
            <button
              onClick={() => addCustomTag('weaknesses', customWeakness)}
              disabled={!customWeakness.trim()}
              className="p-1.5 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="Thêm"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <div className="pt-4 mt-2 bg-white/95 sticky bottom-0 border-t border-slate-100 z-10 pb-1">
        <button
          onClick={handleGenerateClick}
          disabled={isGenerating || !data.name}
          className={`w-full py-3.5 rounded-xl font-display font-bold text-base uppercase tracking-wider transition-all duration-300 shadow-md ${
            isGenerating || !data.name
              ? 'bg-slate-100 cursor-not-allowed text-slate-400 shadow-none border border-slate-200'
              : 'bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-500 hover:from-violet-700 hover:to-rose-600 text-white shadow-violet-200 hover:shadow-lg hover:scale-[1.01]'
          }`}
        >
          {isGenerating ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Đang phân tích điểm...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1.5">
              <Wand2 size={18} /> Tạo Nhận Xét Toán {currentClass || '...'}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

export default InputPanel;