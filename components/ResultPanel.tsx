import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Copy, RotateCcw, Bot, Minimize2, Check, Sparkles, FileSignature, Printer, Share2, FileText, CheckCircle2 } from 'lucide-react';
import { GenerationStatus, StudentData } from '../types';

interface ResultPanelProps {
  result: string;
  compactResult: string;
  status: GenerationStatus;
  studentData: StudentData;
  onRegenerate: () => void;
  onCompact: () => void;
  currentClass: string;
}

const ResultPanel: React.FC<ResultPanelProps> = ({ result, compactResult, status, studentData, onRegenerate, onCompact, currentClass }) => {
  const [copiedMaster, setCopiedMaster] = useState(false);
  const [copiedCompact, setCopiedCompact] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'draft' | 'form'>('draft');
  
  // Form State
  const [teacherName, setTeacherName] = useState('Nguyễn Minh Toán');
  const [schoolName, setSchoolName] = useState('THCS THÔNG MINH');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [editableFormContent, setEditableFormContent] = useState('');
  
  const printRef = useRef<HTMLDivElement>(null);

  // Sync edited comment when AI result changes
  useEffect(() => {
    if (result) {
      setEditableFormContent(getCleanContentForForm(result));
    }
  }, [result]);

  const handleCopyMaster = () => {
    navigator.clipboard.writeText(result);
    setCopiedMaster(true);
    setTimeout(() => setCopiedMaster(false), 2000);
  };

  const handleCopyCompact = () => {
    navigator.clipboard.writeText(compactResult);
    setCopiedCompact(true);
    setTimeout(() => setCopiedCompact(false), 2000);
  };

  const handleCopyZalo = () => {
    const date = new Date(formDate);
    const dateStr = `Ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}`;
    const content = editableFormContent || getCleanContentForForm(result);

    const message = `
📢 THÔNG BÁO TÌNH HÌNH HỌC TẬP MÔN TOÁN
--------------------------------------
👤 Học sinh: ${studentData.name}
🏫 Lớp: ${currentClass || '...'} - Trường: ${schoolName}
📊 Kết quả điểm: ${studentData.scores}

📝 NHẬN XÉT CỦA GIÁO VIÊN:
${content}

--------------------------------------
Giáo viên bộ môn Toán: ${teacherName}
(${dateStr})
`.trim();

    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Clean content helper specifically for Display Form
  function getCleanContentForForm(text: string) {
      let content = text.replace(/\*\*/g, '');
      const introRegex = /^(Chào bạn|Dưới đây là|Đây là|Sau đây là).*?(Mẫu nhận xét:|:|\n)/si;
      content = content.replace(introRegex, '');
      content = content.replace(/^Mẫu nhận xét:\s*/i, '');
      return content.trim();
  }

  const handlePrint = () => {
    if (!printRef.current) return;
    
    const printWindow = window.open('', '', 'height=600,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Phiếu Nhận Xét Môn Toán - Lớp ' + (currentClass || '...') + '</title>');
      printWindow.document.write('<style>');
      printWindow.document.write(`
        body { font-family: 'Times New Roman', serif; padding: 40px; background: #fff; color: #000; }
        .print-container { border: 3px double #000; padding: 35px; max-width: 750px; margin: 0 auto; box-sizing: border-box; }
        .header-title-vn { text-align: center; font-weight: bold; text-transform: uppercase; font-size: 13px; line-height: 1.4; margin-bottom: 2px; }
        .header-slogan { text-align: center; font-weight: bold; font-size: 13px; text-decoration: underline; text-underline-offset: 4px; margin-bottom: 20px; }
        .header-flex { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 15px; margin-bottom: 30px; }
        .school-name { font-weight: bold; text-transform: uppercase; font-size: 14px; }
        .doc-no { font-size: 13px; }
        .title { font-weight: bold; text-transform: uppercase; font-size: 22px; text-align: center; margin-top: 25px; margin-bottom: 5px; tracking-wide: 1px; }
        .subtitle { text-align: center; font-style: italic; font-size: 15px; margin-bottom: 30px; }
        .student-info { font-size: 16px; margin-bottom: 25px; line-height: 1.6; }
        .content { font-size: 15px; line-height: 1.8; text-align: justify; margin-bottom: 45px; text-indent: 30px; white-space: pre-wrap; word-wrap: break-word; }
        .footer-date { text-align: right; font-style: italic; font-size: 15px; margin-bottom: 5px; }
        .footer-sig { display: flex; justify-content: flex-end; }
        .signature-block { text-align: center; width: 250px; font-size: 15px; }
        .signature-title { font-weight: bold; text-transform: uppercase; margin-bottom: 65px; }
        .teacher-name { font-weight: bold; font-size: 16px; }
        @media print {
          body { padding: 0; }
          .print-container { border: 3px double #000; }
        }
      `);
      printWindow.document.write('</style></head><body>');
      
      // Build HTML content statically to avoid print form-field value issues
      const date = new Date(formDate);
      const dateStr = `Ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}`;
      
      const printHTML = `
        <div class="print-container">
          <div class="header-title-vn">Cộng Hòa Xã Hội Chủ Nghĩa Việt Nam</div>
          <div class="header-slogan">Độc lập - Tự do - Hạnh phúc</div>
          
          <div class="header-flex">
            <div style="text-align: left;">
              <div class="school-name">${schoolName}</div>
              <div style="font-size: 13px; font-style: italic;">Lớp Chủ Nhiệm: ${currentClass || '...'}</div>
            </div>
            <div class="doc-no">
              <div>Số: ...../NX-GVBM</div>
            </div>
          </div>
          
          <div class="title">PHIẾU NHẬN XÉT MÔN TOÁN</div>
          <div class="subtitle">Học kỳ / Năm học: 2025 - 2026</div>
          
          <div class="student-info">
            <div>Kính gửi Phụ huynh em: <span style="font-weight: bold; text-transform: uppercase; font-size: 17px;">${studentData.name}</span></div>
            <div>Lớp: <b>${currentClass || '...'}</b> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Điểm kiểm tra Toán: <i>${studentData.scores || 'Chưa cập nhật'}</i></div>
          </div>
          
          <div class="content">${editableFormContent}</div>
          
          <div class="footer-date">${dateStr}</div>
          <div class="footer-sig">
            <div class="signature-block">
              <div class="signature-title">Giáo viên bộ môn</div>
              <div class="teacher-name">${teacherName}</div>
            </div>
          </div>
        </div>
      `;
      
      printWindow.document.write(printHTML);
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  if (status === 'idle') {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-400 bg-white/70 backdrop-blur-xl rounded-3xl border border-slate-200/50 shadow-lg relative overflow-hidden">
        {/* Animated grid background */}
        <div className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
        <div className="w-20 h-20 bg-gradient-to-tr from-violet-100 to-fuchsia-100 rounded-2xl flex items-center justify-center mb-5 shadow-inner animate-pulse">
           <Bot size={40} className="text-violet-500" />
        </div>
        <p className="text-lg font-display font-bold text-slate-700">Sổ Tay Giáo Viên Toán {currentClass || '...'}</p>
        <p className="text-xs text-slate-500 mt-1.5 text-center max-w-xs leading-relaxed font-medium">
          Chọn học sinh bên trái, lựa chọn các phẩm chất học tập Toán và nhấn nút tạo nhận xét! ✨
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden relative backdrop-blur-xl transition-all">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-700 to-fuchsia-700 px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-white z-10 relative shadow-md">
        <h2 className="font-display font-bold flex items-center gap-2.5 text-base">
          <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
            <Sparkles size={16} className="text-yellow-200 animate-spin-slow" fill="currentColor" />
          </div>
          {viewMode === 'draft' ? 'NHẬP LIỆU AI GENERATED' : 'PHIẾU IN CHÍNH THỨC'}
        </h2>
        
        {status === 'success' && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {/* View Toggle */}
            <div className="bg-black/25 rounded-xl p-1 flex border border-white/10 shadow-inner">
                <button
                    onClick={() => setViewMode('draft')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        viewMode === 'draft' ? 'bg-white text-violet-800 shadow-sm' : 'text-white/80 hover:text-white'
                    }`}
                >
                    <FileText size={14} /> Bản Nháp
                </button>
                <button
                    onClick={() => setViewMode('form')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        viewMode === 'form' ? 'bg-white text-violet-800 shadow-sm' : 'text-white/80 hover:text-white'
                    }`}
                >
                    <FileSignature size={14} /> In Phiếu {currentClass || '...'}
                </button>
            </div>

            {viewMode === 'draft' ? (
                <button
                    onClick={onRegenerate}
                    className="p-1.5 text-white/80 hover:text-white transition-all rounded-lg hover:bg-white/10 flex items-center gap-1 text-xs font-bold"
                    title="Viết lại kiểu khác"
                >
                    <RotateCcw size={16} /> Thử lại
                </button>
            ) : (
                <>
                    <button
                        onClick={handleCopyZalo}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/25"
                        title="Sao chép văn bản để gửi Zalo cho phụ huynh"
                    >
                        <Share2 size={14} />
                        {copied ? 'Đã chép' : 'Gửi Zalo'}
                    </button>
                    <button
                        onClick={handlePrint}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 bg-white text-violet-800 hover:bg-slate-50 shadow-md font-bold"
                    >
                        <Printer size={14} /> In Phiếu
                    </button>
                </>
            )}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-slate-50/50">
        
        {status === 'loading' ? (
          <div className="flex flex-col items-center justify-center h-full space-y-4">
             <div className="relative w-16 h-16">
                <div className="absolute top-0 left-0 w-full h-full border-4 border-violet-100 rounded-full"></div>
                <div className="absolute top-0 left-0 w-full h-full border-4 border-transparent border-t-fuchsia-600 border-r-violet-600 rounded-full animate-spin"></div>
             </div>
             <div className="text-center space-y-1">
               <p className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-fuchsia-600 font-bold text-base animate-pulse">AI đang viết nhận xét Toán...</p>
               <p className="text-slate-400 text-xs font-semibold">Phân tích Đại số và Hình học của học sinh</p>
             </div>
          </div>
        ) : status === 'error' ? (
          <div className="h-full flex flex-col items-center justify-center text-rose-500 p-6 text-center">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mb-3 text-2xl animate-bounce">
              ⚠️
            </div>
            <p className="mb-1 text-lg font-bold text-rose-600">Lỗi kết nối AI</p>
            <p className="text-slate-500 text-xs mb-4 max-w-xs leading-relaxed font-semibold">{result}</p>
            <button 
              onClick={onRegenerate}
              className="px-5 py-2 bg-rose-500 text-white rounded-xl text-xs font-bold hover:bg-rose-600 shadow-md transition-all"
            >
              Thử lại ngay
            </button>
          </div>
        ) : (
          viewMode === 'draft' ? (
            <div className="p-4 h-full flex flex-col lg:flex-row gap-4 relative">
                {/* AI Master Panel */}
                <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                        <span className="text-violet-800 text-xs font-bold flex items-center gap-1.5">
                            <Sparkles size={14} className="text-violet-600" /> Nháp Chi Tiết (AI Master)
                        </span>
                    </div>
                    <div className="p-4 overflow-y-auto flex-1 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap font-sans">
                        <div className="prose prose-sm max-w-none prose-strong:text-fuchsia-700 prose-strong:font-bold">
                            <ReactMarkdown>{result}</ReactMarkdown>
                        </div>
                    </div>
                    <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex justify-end">
                        <button
                            onClick={handleCopyMaster}
                            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                                copiedMaster ? 'bg-emerald-500 text-white' : 'bg-violet-600 hover:bg-violet-700 text-white'
                            }`}
                        >
                            {copiedMaster ? <Check size={14} /> : <Copy size={14} />}
                            {copiedMaster ? 'Đã sao chép' : 'Chép Bản Chi Tiết'}
                        </button>
                    </div>
                </div>

                {/* vnEdu Panel */}
                <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                        <span className="text-fuchsia-800 text-xs font-bold flex items-center gap-1.5">
                            <Minimize2 size={14} className="text-fuchsia-600" /> Rút Gọn Sổ Điểm (vnEdu)
                        </span>
                        <button
                            onClick={onCompact}
                            className="p-1 text-fuchsia-400 hover:text-fuchsia-600 rounded-lg transition-colors flex gap-1 items-center text-[10px] font-bold"
                            title="Tạo lại bản rút gọn"
                        >
                            <RotateCcw size={12} /> Tạo lại
                        </button>
                    </div>
                    <div className="p-4 overflow-y-auto flex-1 text-sm leading-relaxed text-slate-700 relative font-sans">
                        {compactResult ? (
                            <div className="whitespace-pre-wrap">{compactResult}</div>
                        ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80">
                                <div className="animate-spin rounded-full h-6 w-6 border-2 border-transparent border-t-fuchsia-600 border-r-fuchsia-600 mb-2"></div>
                                <p className="text-[11px] font-bold text-fuchsia-800/60 animate-pulse">Đang cô đọng...</p>
                            </div>
                        )}
                    </div>
                    <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex justify-end">
                        <button
                            onClick={handleCopyCompact}
                            disabled={!compactResult}
                            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                                !compactResult 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                                    : copiedCompact ? 'bg-emerald-500 text-white' : 'bg-fuchsia-600 hover:bg-fuchsia-700 text-white'
                            }`}
                        >
                            {copiedCompact ? <Check size={14} /> : <Copy size={14} />}
                            {copiedCompact ? 'Đã sao chép' : 'Chép Bản vnEdu'}
                        </button>
                    </div>
                </div>
            </div>
          ) : (
            <div className="p-6 flex flex-col items-center">
                {/* Form Controls */}
                <div className="w-full max-w-[700px] mb-4 grid grid-cols-3 gap-3 bg-slate-100 p-3 rounded-2xl border border-slate-200">
                     <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Trường học</label>
                        <input 
                            type="text" 
                            value={schoolName}
                            onChange={(e) => setSchoolName(e.target.value)}
                            className="w-full bg-transparent border-b border-slate-300 focus:border-violet-500 outline-none py-0.5 font-bold text-xs text-slate-700"
                        />
                     </div>
                     <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Giáo viên Toán</label>
                        <input 
                            type="text" 
                            value={teacherName}
                            onChange={(e) => setTeacherName(e.target.value)}
                            className="w-full bg-transparent border-b border-slate-300 focus:border-violet-500 outline-none py-0.5 font-bold text-xs text-slate-700"
                        />
                     </div>
                     <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Ngày ký</label>
                        <input 
                            type="date" 
                            value={formDate}
                            onChange={(e) => setFormDate(e.target.value)}
                            className="w-full bg-transparent border-b border-slate-300 focus:border-violet-500 outline-none py-0.5 font-bold text-xs text-slate-700"
                        />
                     </div>
                </div>

                {/* Printable Paper Canvas */}
                <div className="w-full max-w-[700px] bg-white px-10 py-10 shadow-lg text-black font-serif border-4 border-double border-slate-800 relative select-text" ref={printRef}>
                    <div className="print-container">
                        {/* Custom decorative seal/logo placeholder */}
                        <div className="absolute top-8 left-8 opacity-[0.03] pointer-events-none">
                            <GraduationCapIcon size={180} />
                        </div>

                        {/* Top Headers */}
                        <div className="text-center font-bold text-[12px] uppercase mb-0.5">Cộng Hòa Xã Hội Chủ Nghĩa Việt Nam</div>
                        <div className="text-center font-bold text-[12px] underline underline-offset-4 mb-4">Độc lập - Tự do - Hạnh phúc</div>
                        
                        <div className="flex justify-between items-end mt-4 mb-6">
                            <div className="text-left">
                                <div className="font-bold uppercase text-[12px]">{schoolName}</div>
                                <div className="text-[11px] italic">Lớp Chủ Nhiệm: {currentClass || '...'}</div>
                            </div>
                            <div className="text-right text-[11px]">
                                <div>Số: ...../NX-GVBM</div>
                            </div>
                        </div>
                        
                        <h1 className="font-bold text-xl uppercase mt-6 mb-1 tracking-wide text-center">PHIẾU NHẬN XÉT MÔN TOÁN</h1>
                        <div className="w-20 h-[1.5px] bg-black mx-auto mb-6"></div>

                        {/* Student Details */}
                        <div className="mb-4 text-sm leading-relaxed">
                            <p className="mb-1">Kính gửi Phụ huynh học sinh: <b className="uppercase text-base">{studentData.name}</b></p>
                            <p className="mb-1">Lớp học: <b>{currentClass || '...'}</b> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Điểm đánh giá môn Toán: <i>{studentData.scores || 'Chưa cập nhật'}</i></p>
                        </div>

                        {/* Editable Content Area */}
                        <div className="mb-6 relative group">
                            {/* Visual indicator that this is editable */}
                            <span className="absolute -top-4 right-0 text-[10px] text-slate-300 font-bold font-sans uppercase group-hover:text-violet-400 transition-colors pointer-events-none">
                                ✎ Click để sửa nhận xét
                            </span>
                            <textarea
                                value={editableFormContent}
                                onChange={(e) => setEditableFormContent(e.target.value)}
                                className="w-full bg-amber-50/30 hover:bg-amber-50/65 focus:bg-white text-justify text-sm leading-relaxed p-2 border border-dashed border-transparent hover:border-violet-300 focus:border-violet-500 rounded-lg outline-none resize-none font-serif min-h-[160px] whitespace-pre-wrap shadow-inner"
                                style={{ textIndent: '30px' }}
                                rows={6}
                            />
                        </div>

                        {/* Footer and Signatures */}
                        <div className="flex justify-end mt-6">
                            <div className="text-center w-60 text-sm">
                                <p className="italic text-[12px] mb-1">
                                    Ngày {new Date(formDate).getDate()} tháng {new Date(formDate).getMonth() + 1} năm {new Date(formDate).getFullYear()}
                                </p>
                                <p className="font-bold uppercase text-[12px] mb-14">Giáo viên bộ môn Toán</p>
                                <p className="font-bold text-sm">{teacherName}</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center gap-1.5 text-slate-400 text-[11px] mt-3 bg-violet-50/50 px-3 py-1.5 rounded-lg border border-violet-100/60 font-semibold font-sans">
                    <CheckCircle2 size={13} className="text-violet-500" />
                    <span>Thầy cô có thể sửa nội dung nhận xét trực tiếp trên giấy trước khi in!</span>
                </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};

const GraduationCapIcon = ({ size }: { size: number }) => (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="0.8" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
);

export default ResultPanel;