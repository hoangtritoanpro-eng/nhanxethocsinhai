import React, { useState, useEffect } from 'react';
import { X, Save, Database, HelpCircle } from 'lucide-react';

interface CommentBankModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommentBankModal: React.FC<CommentBankModalProps> = ({ isOpen, onClose }) => {
  const [excellent, setExcellent] = useState('');
  const [good, setGood] = useState('');
  const [fair, setFair] = useState('');
  const [passed, setPassed] = useState('');
  const [failed, setFailed] = useState('');

  useEffect(() => {
    if (isOpen) {
      const saved = localStorage.getItem('custom_comment_bank');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          // Migration/fallback check: if the user had excellent_good previously
          setExcellent(parsed.excellent || parsed.excellent_good || '');
          setGood(parsed.good || parsed.excellent_good || '');
          setFair(parsed.fair || '');
          setPassed(parsed.passed || '');
          setFailed(parsed.failed || '');
        } catch (e) {
          console.error("Lỗi khi giải mã custom_comment_bank từ localStorage:", e);
        }
      }
    }
  }, [isOpen]);

  // Handle ESC key press to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSave = () => {
    const data = {
      excellent: excellent,
      good: good,
      fair: fair,
      passed: passed,
      failed: failed,
    };
    localStorage.setItem('custom_comment_bank', JSON.stringify(data));
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-2xl rounded-[2rem] w-full max-w-3xl max-h-[90vh] flex flex-col z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-500"></div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 mt-1.5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-100 text-violet-700 rounded-xl">
              <Database size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 font-display">
                Ngân Hàng Câu Nhận Xét Mẫu Cá Nhân Hóa
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Tự định nghĩa văn phong nhận xét theo từng thang điểm để AI học hỏi và bắt chước.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-full hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Fields Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="bg-violet-50/50 border border-violet-100 rounded-2xl p-4 flex gap-3 text-xs leading-relaxed text-violet-800">
            <HelpCircle size={20} className="text-violet-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold mb-1">Thầy cô nên thiết lập như thế nào?</p>
              <p>
                Hãy dán vào mỗi ô khoảng <strong>2-3 câu mẫu</strong> khác nhau (mỗi câu một dòng hoặc cách nhau bằng dấu chấm) thể hiện đúng từ vựng và cấu trúc mà thầy cô ưa thích cho nhóm điểm đó. AI sẽ phân tích các đặc trưng này (độ dài, cách xưng hô, tính chuyên môn) để tạo ra nhận xét mới tương ứng cho từng học sinh. Nếu để trống một ô, hệ thống sẽ tự động dùng mẫu mặc định.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Thang Xuất sắc (9.0 - 10.0) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-violet-800 uppercase tracking-wider flex items-center justify-between">
                <span>XUẤT SẮC (9.0 - 10.0)</span>
                <span className="text-[10px] text-slate-400 font-mono normal-case">Excellent</span>
              </label>
              <textarea
                value={excellent}
                onChange={(e) => setExcellent(e.target.value)}
                placeholder="Ví dụ:&#13;Em học tập xuất sắc, có tư duy toán học cực kỳ nhạy bén, luôn chủ động giải các bài tập nâng cao.&#13;Em tiếp thu bài xuất sắc, tính toán nhanh và chính xác, là gương mẫu tích cực của lớp."
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-violet-500 focus:bg-white transition-all resize-none leading-relaxed font-sans placeholder-slate-400 shadow-inner"
              />
            </div>

            {/* Thang Giỏi (8.0 - 8.9) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-indigo-750 uppercase tracking-wider flex items-center justify-between">
                <span>GIỎI (8.0 - 8.9)</span>
                <span className="text-[10px] text-slate-400 font-mono normal-case">Good</span>
              </label>
              <textarea
                value={good}
                onChange={(e) => setGood(e.target.value)}
                placeholder="Ví dụ:&#13;Em học tập tích cực, có năng lực tư duy tốt và làm bài cẩn thận.&#13;Em tiếp thu bài nhanh, trình bày lời giải rõ ràng và khoa học."
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-indigo-500 focus:bg-white transition-all resize-none leading-relaxed font-sans placeholder-slate-400 shadow-inner"
              />
            </div>

            {/* Thang Khá (6.5 - 7.9) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center justify-between">
                <span>KHÁ (6.5 - 7.9)</span>
                <span className="text-[10px] text-slate-400 font-mono normal-case">Fair</span>
              </label>
              <textarea
                value={fair}
                onChange={(e) => setFair(e.target.value)}
                placeholder="Ví dụ:&#13;Em nắm vững kiến thức cơ bản môn Toán, học tập cẩn thận và có ý thức xây dựng bài.&#13;Em làm bài khá tốt, tuy nhiên cần cẩn thận hơn trong tính toán đại số để tránh sai sót."
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white transition-all resize-none leading-relaxed font-sans placeholder-slate-400 shadow-inner"
              />
            </div>

            {/* Thang Đạt (5.0 - 6.4) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center justify-between">
                <span>ĐẠT (5.0 - 6.4)</span>
                <span className="text-[10px] text-slate-400 font-mono normal-case">Passed</span>
              </label>
              <textarea
                value={passed}
                onChange={(e) => setPassed(e.target.value)}
                placeholder="Ví dụ:&#13;Em hoàn thành cơ bản chương trình học môn Toán, cần rèn luyện thêm kỹ năng vẽ hình.&#13;Em có cố gắng, cần tập trung hơn trong giờ học và chịu khó làm bài tập về nhà."
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-amber-500 focus:bg-white transition-all resize-none leading-relaxed font-sans placeholder-slate-400 shadow-inner"
              />
            </div>

            {/* Thang Chưa Đạt (< 5.0) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center justify-between">
                <span>CHƯA ĐẠT (&lt; 5.0)</span>
                <span className="text-[10px] text-slate-400 font-mono normal-case">Failed</span>
              </label>
              <textarea
                value={failed}
                onChange={(e) => setFailed(e.target.value)}
                placeholder="Ví dụ:&#13;Em tiếp thu bài còn chậm, kỹ năng tính toán và giải toán còn nhiều hạn chế.&#13;Em cần nỗ lực nhiều hơn, chú ý lắng nghe thầy cô giảng bài và chăm chỉ tự học."
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-rose-500 focus:bg-white transition-all resize-none leading-relaxed font-sans placeholder-slate-400 shadow-inner"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 font-sans">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition-all"
          >
            Đóng
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white px-5 py-2 rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.01]"
          >
            <Save size={14} />
            Lưu thiết lập
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommentBankModal;
