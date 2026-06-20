import React, { useRef, useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Trash2, FileSpreadsheet, AlertCircle, Users, Star, Search, X, CheckCircle, Loader2, Sparkles, Download, Play, StopCircle, Table, Check, Database } from 'lucide-react';
import { ImportedStudent } from '../types';
import { generateBatchStudentComment } from '../services/geminiService';

interface BatchPanelProps {
  students: ImportedStudent[];
  setStudents: (students: ImportedStudent[]) => void;
  onSelectStudent: (student: ImportedStudent) => void;
  onOpenCommentBank: () => void;
  currentClass: string;
  onChangeClass: (val: string) => void;
}

const BatchPanel: React.FC<BatchPanelProps> = ({ students, setStudents, onSelectStudent, onOpenCommentBank, currentClass, onChangeClass }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Grid View State
  const [headers, setHeaders] = useState<string[]>(() => {
    const saved = localStorage.getItem('batch_headers');
    return saved ? JSON.parse(saved) : [];
  });
  const [commentColIndex, setCommentColIndex] = useState<number>(() => {
    const saved = localStorage.getItem('batch_comment_col_idx');
    return saved ? parseInt(saved, 10) : -1;
  });
  const [finalScoreColIndex, setFinalScoreColIndex] = useState<number>(() => {
    const saved = localStorage.getItem('batch_final_score_col_idx');
    return saved ? parseInt(saved, 10) : -1;
  });
  const [avgScoreColIndex, setAvgScoreColIndex] = useState<number>(() => {
    const saved = localStorage.getItem('batch_avg_score_col_idx');
    return saved ? parseInt(saved, 10) : -1;
  });
  const [originalWorkbookBase64, setOriginalWorkbookBase64] = useState<string>(() => {
    return localStorage.getItem('batch_original_workbook_base64') || '';
  });
  const [sheetName, setSheetName] = useState<string>(() => {
    return localStorage.getItem('batch_sheet_name') || '';
  });

  useEffect(() => {
    localStorage.setItem('batch_headers', JSON.stringify(headers));
  }, [headers]);

  useEffect(() => {
    localStorage.setItem('batch_comment_col_idx', commentColIndex.toString());
  }, [commentColIndex]);

  useEffect(() => {
    localStorage.setItem('batch_final_score_col_idx', finalScoreColIndex.toString());
  }, [finalScoreColIndex]);

  useEffect(() => {
    localStorage.setItem('batch_avg_score_col_idx', avgScoreColIndex.toString());
  }, [avgScoreColIndex]);

  useEffect(() => {
    localStorage.setItem('batch_original_workbook_base64', originalWorkbookBase64);
  }, [originalWorkbookBase64]);

  useEffect(() => {
    localStorage.setItem('batch_sheet_name', sheetName);
  }, [sheetName]);
  
  // Batch Generation State
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Helper to generate rule-based comment from Final Score (Cuối kỳ)
  const getRuleBasedComment = (scoreVal: any): string => {
      const score = typeof scoreVal === 'string' ? parseFloat(scoreVal.replace(',', '.')) : parseFloat(scoreVal);
      if (isNaN(score)) return "";
      
      if (score >= 9.0) return `Em học tốt môn Toán lớp ${currentClass || '...'}, tư duy logic nhạy bén, tính toán chính xác và luôn hoàn thành xuất sắc các bài tập khó. Mong em tiếp tục phát huy.`;
      if (score >= 8.0) return `Em tiếp thu tốt kiến thức môn Toán Đại số và Hình học lớp ${currentClass || '...'}, trình bày bài cẩn thận và có tinh thần tự giác cao trong học tập.`;
      if (score >= 6.5) return `Em đạt kết quả khá môn Toán. Cần cẩn thận hơn khi tính toán đại số và tích cực luyện thêm kỹ năng chứng minh hình học.`;
      if (score >= 5.0) return `Em hoàn thành cơ bản chương trình môn Toán. Cần chăm chỉ làm bài tập về nhà, chú ý nghe giảng phần lý thuyết trên lớp.`;
      return `Em tiếp thu kiến thức Toán còn chậm, kỹ năng tính toán và vẽ hình còn yếu. Cần nỗ lực nhiều hơn và chú ý nghe giảng để cải thiện kết quả.`;
  };

  // Generate and Download Excel Template
  const handleDownloadTemplate = () => {
    const templateHeaders = [
      [`BẢNG ĐIỂM CHI TIẾT MÔN TOÁN - LỚP ${currentClass || '8/5'}`],
      [`Năm học: 2025 - 2026 | Giáo viên bộ môn Toán`],
      [],
      ["STT", "Mã HS", "Họ đệm", "Tên học sinh", "Lớp", "TX1", "TX2", "TX3", "TX4", "Giữa kỳ", "Cuối kỳ", "TBM", "Nhận xét"]
    ];

    const templateRows = [
      [1, "HS001", "Nguyễn Văn", "An", currentClass || "8/5", 8, 9, 8, 9, 8.5, 9.0, 8.7, ""],
      [2, "HS002", "Trần Thị", "Bình", currentClass || "8/5", 7, 7, 8, 6, 7.0, 7.5, 7.2, ""],
      [3, "HS003", "Lê Hoàng", "Chương", currentClass || "8/5", 9, 10, 9, 10, 9.5, 10.0, 9.8, ""],
      [4, "HS004", "Phạm Minh", "Danh", currentClass || "8/5", 5, 6, 5, 6, 5.5, 6.0, 5.7, ""],
      [5, "HS005", "Vũ Hoàng", "Đông", currentClass || "8/5", 4, 5, 4, 3, 4.5, 4.0, 4.2, ""],
    ];

    const data = [...templateHeaders, ...templateRows];
    const ws = XLSX.utils.aoa_to_sheet(data);
    
    // Simple borders and header merges
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 12 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 12 } }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachLop");
    XLSX.writeFile(wb, `Mau_Bang_Diem_Toan_Lop_${(currentClass || '8_5').replace('/', '_')}.xlsx`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      setTimeout(() => {
        try {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          
          const wbBase64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
          setOriginalWorkbookBase64(wbBase64);
          setSheetName(firstSheetName);

          const worksheet = workbook.Sheets[firstSheetName];
          
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

          if (jsonData.length < 4) {
            setError("File Excel quá ngắn hoặc không đúng định dạng.");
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

          // 1. Detect Header Row
          let headerRowIdx = -1;
          for (let i = 0; i < Math.min(jsonData.length, 15); i++) {
              const rowStr = JSON.stringify(jsonData[i]).toLowerCase();
              if (rowStr.includes('họ và tên') || rowStr.includes('họ tên') || (rowStr.includes('stt') && rowStr.includes('tên')) || (rowStr.includes('stt') && rowStr.includes('điểm'))) {
                  headerRowIdx = i;
                  break;
              }
          }

          if (headerRowIdx === -1) {
              headerRowIdx = 3; 
          }

          const detectedHeaders = jsonData[headerRowIdx].map(h => h ? String(h).trim() : '');
          
          // Force separate Họ đệm and Tên headers for Column C (index 2) and Column D (index 3) to prevent merging
          if (detectedHeaders[2] && (detectedHeaders[2].toLowerCase().includes('họ và tên') || detectedHeaders[2].toLowerCase().includes('họ tên') || detectedHeaders[2].toLowerCase().includes('họ đệm'))) {
              detectedHeaders[2] = "Họ đệm";
              if (!detectedHeaders[3] || detectedHeaders[3] === '') {
                  detectedHeaders[3] = "Tên";
              }
          }
          
          setHeaders(detectedHeaders);

          // 2. Locate columns based on Vietnamese MOET standards
          let firstNameIdx = -1;
          let lastNameIdx = -1;
          let fullNameIdx = -1;
          let cIdx = -1; // Comment Index
          let sIdx = -1; // Score Index (Final)
          let avgScoreIdx = -1; // Average Score Index

          detectedHeaders.forEach((h, idx) => {
              const lowerH = h.toLowerCase();
              if (lowerH.includes('nhận xét') || lowerH.includes('ghi chú')) {
                  cIdx = idx;
              }
              if ((lowerH.includes('cuối') && (lowerH.includes('kỳ') || lowerH.includes('kì'))) || lowerH === 'ck' || lowerH === 'thi') {
                  sIdx = idx;
              }
              if (lowerH.includes('tbm') || lowerH === 'tb' || lowerH.includes('trung bình') || lowerH.includes('tổng kết') || lowerH.includes('đtbmhk') || lowerH.includes('đtb')) {
                  avgScoreIdx = idx;
              }
              if (lowerH.includes('họ và tên') || lowerH.includes('họ tên')) {
                  fullNameIdx = idx;
              } else if (lowerH.includes('họ đệm') || lowerH.includes('họ và chữ đệm') || lowerH === 'họ') {
                  lastNameIdx = idx;
              } else if (lowerH.includes('tên')) {
                  firstNameIdx = idx;
              }
          });
          
          // Fallback if columns not labeled
          if (cIdx === -1 && detectedHeaders.length > 12) cIdx = 12; // Force to Column M (index 12)
          else if (cIdx === -1 && detectedHeaders.length > 10) cIdx = detectedHeaders.length - 1; 
          
          if (sIdx === -1 && detectedHeaders.length > 10) sIdx = 10; // Fallback to Column K (index 10 - Cuối kỳ)
          else if (sIdx === -1 && detectedHeaders.length > 8) sIdx = 8; 
          
          if (avgScoreIdx === -1 && detectedHeaders.length > 11) avgScoreIdx = 11; // Fallback to Column L (index 11 - TBM)
          else if (avgScoreIdx === -1 && detectedHeaders.length > 9) avgScoreIdx = 9;

          setCommentColIndex(cIdx);
          setFinalScoreColIndex(sIdx);
          setAvgScoreColIndex(avgScoreIdx);

          // 3. Process Data Rows
          const dataRows = jsonData.slice(headerRowIdx + 1);
          
          const filteredRows: { row: any[]; originalRowIdx: number }[] = [];
          for (let i = 0; i < dataRows.length; i++) {
              const row = dataRows[i];
              if (!row || row.length === 0) continue;
              
              // Immediately break if any cell in the row contains "THỐNG KÊ" (case-insensitive)
              const containsThongKe = row.some(cell => cell !== null && cell !== undefined && String(cell).toUpperCase().includes("THỐNG KÊ"));
              if (containsThongKe) {
                  break;
              }
              filteredRows.push({
                  row: row,
                  originalRowIdx: headerRowIdx + 1 + i
              });
          }

          const mappedStudents: ImportedStudent[] = filteredRows.map((item): ImportedStudent | null => {
            const row = item.row;
            const originalRowIdx = item.originalRowIdx;

            // Check that the STT column (index 0) has a valid number
            const sttVal = row[0] !== undefined && row[0] !== null ? String(row[0]).trim() : '';
            const sttNum = parseFloat(sttVal);
            if (isNaN(sttNum)) return null;

            // Extract Name dynamically
            let name = "";
            if (fullNameIdx !== -1 && row[fullNameIdx]) {
              name = String(row[fullNameIdx]).trim();
            } else if (lastNameIdx !== -1 && row[lastNameIdx] !== undefined && firstNameIdx !== -1 && row[firstNameIdx] !== undefined) {
              name = `${row[lastNameIdx]} ${row[firstNameIdx]}`.trim();
            } else if (firstNameIdx !== -1 && row[firstNameIdx]) {
              name = String(row[firstNameIdx]).trim();
            } else if (row[1] && typeof row[1] === 'string') {
              name = row[1];
            }

            if (!name || name.trim() === '' || name.toLowerCase().includes('tổng kết') || name.toLowerCase().includes('trung bình')) return null;

            // Get Final Score
            const finalScoreVal = sIdx !== -1 ? row[sIdx] : undefined;
            
            // Get Average Score
            const avgScoreVal = avgScoreIdx !== -1 ? row[avgScoreIdx] : undefined;

            // Get Existing Comment
            const existingComment = cIdx !== -1 ? row[cIdx] : '';

            // Do NOT auto-fill rule-based comment anymore. Only load existing comment from file
            let finalComment = '';
            if (existingComment && String(existingComment).trim().length > 0) {
                finalComment = String(existingComment);
            }

            // Update row with comment
            const newRawRow = [...row];
            if (cIdx !== -1) {
                while (newRawRow.length <= cIdx) newRawRow.push('');
                newRawRow[cIdx] = finalComment;
            }

            return {
              id: sttNum,
              name: name.trim(),
              finalScore: finalScoreVal,
              avgScore: avgScoreVal,
              generatedComment: finalComment,
              status: finalComment ? 'success' : 'idle',
              rawRow: newRawRow,
              originalRowIdx: originalRowIdx
            };
          }).filter((s): s is ImportedStudent => s !== null);

          if (mappedStudents.length === 0) {
             setError("Không tìm thấy dữ liệu học sinh trong file Excel.");
          } else {
             setStudents(mappedStudents);
             setSuccessMessage(`Đã nhập thành công ${mappedStudents.length} học sinh lớp ${currentClass || '...'}. Cột điểm trung bình: ${avgScoreIdx !== -1 ? detectedHeaders[avgScoreIdx] : 'Tự động'}, cột Nhận xét: ${cIdx !== -1 ? detectedHeaders[cIdx] : 'Tự động'}.`);
             setTimeout(() => setSuccessMessage(null), 5000);
          }
          
          if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err) {
          console.error(err);
          setError("Lỗi khi giải mã file Excel. Hãy tải file mẫu để kiểm tra cấu trúc.");
        } finally {
          setIsLoading(false);
        }
      }, 100);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleBatchGenerate = async () => {
    if (students.length === 0) return;
    
    setIsBatchRunning(true);
    setProcessedCount(0);
    abortControllerRef.current = new AbortController();

    const updatedStudents = students.map(s => ({ ...s }));
    
    let idx = 0;
    for (const student of updatedStudents) {
        if (abortControllerRef.current.signal.aborted) break;

        updatedStudents[idx] = { ...student, status: 'loading' };
        setStudents([...updatedStudents]); 

        try {
            const comment = await generateBatchStudentComment(student, currentClass || '8/5');
            updatedStudents[idx] = { 
                ...student, 
                generatedComment: comment,
                status: 'success'
            };
            
            if (commentColIndex !== -1 && student.rawRow) {
                const updatedRow = [...student.rawRow];
                updatedRow[commentColIndex] = comment;
                updatedStudents[idx].rawRow = updatedRow;
            }

        } catch (e) {
            updatedStudents[idx] = { ...student, status: 'error' };
        }

        setStudents([...updatedStudents]);
        setProcessedCount(idx + 1);
        idx++;
        
        await new Promise(resolve => setTimeout(resolve, 4000));
    }

    setIsBatchRunning(false);
    setSuccessMessage(`Đã tạo nhận xét môn Toán hàng loạt cho lớp ${currentClass || '...'} bằng AI!`);

    try {
      handleExportExcel(updatedStudents);
    } catch (err) {
      console.error("Lỗi khi tự động xuất Excel:", err);
    }
  };

  const handleStopBatch = () => {
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
      }
      setIsBatchRunning(false);
  };

  const handleExportExcel = (customStudents?: ImportedStudent[]) => {
    const studentsToUse = customStudents || students;
    if (studentsToUse.length === 0) return;

    try {
      // 1. Kiểm tra xem có originalWorkbook không
      if (!originalWorkbookBase64) {
          alert('Vui lòng tải file Excel lên trước!');
          return;
      }

      const originalWorkbook = XLSX.read(originalWorkbookBase64, { type: 'base64' });
      const firstSheetName = originalWorkbook.SheetNames[0];
      if (!firstSheetName) {
          alert('Không tìm thấy Sheet nào trong file Excel!');
          return;
      }
      const worksheet = originalWorkbook.Sheets[firstSheetName];

      const sheetData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      // 2. Tìm tọa độ cột chứa chữ 'Nhận xét' ở dòng tiêu đề
      let headerRowIdx = -1;
      for (let i = 0; i < Math.min(sheetData.length, 20); i++) {
          const rowStr = JSON.stringify(sheetData[i]).toLowerCase();
          if (rowStr.includes('họ và tên') || rowStr.includes('họ tên') || (rowStr.includes('stt') && rowStr.includes('tên')) || (rowStr.includes('stt') && rowStr.includes('điểm'))) {
              headerRowIdx = i;
              break;
          }
      }

      if (headerRowIdx === -1) {
          headerRowIdx = 3; // Dòng tiêu đề mặc định
      }

      const headerRow = sheetData[headerRowIdx] || [];
      let commentColIdx = -1;
      for (let j = 0; j < headerRow.length; j++) {
          const cellVal = String(headerRow[j] || '').trim().toLowerCase();
          if (cellVal.includes('nhận xét') || cellVal.includes('ghi chú')) {
              commentColIdx = j;
              break;
          }
      }

      // Nếu không tìm thấy cột Nhận xét, thêm mới ở cuối dòng tiêu đề
      if (commentColIdx === -1) {
          commentColIdx = headerRow.length;
          const cellAddress = XLSX.utils.encode_cell({ r: headerRowIdx, c: commentColIdx });
          worksheet[cellAddress] = { t: 's', v: 'Nhận xét' };
      }

      // 3. Viết vòng lặp duyệt qua danh sách học sinh (những em đã có kết quả chạy AI)
      studentsToUse.forEach(student => {
        if (!student.generatedComment) return;

        let matchedRowIdx = -1;

        // 4. Đối chiếu Số Thứ Tự (STT) hoặc Họ Tên để tìm chỉ mục dòng tương ứng trong Worksheet
        for (let r = headerRowIdx + 1; r < sheetData.length; r++) {
          const row = sheetData[r];
          if (!row) continue;

          // Đối chiếu STT
          const cellStt = row[0] !== undefined && row[0] !== null ? String(row[0]).trim() : '';
          const sttNum = parseFloat(cellStt);

          // Trích xuất Họ Tên trong dòng Excel
          let rowName = "";
          let lastNameIdx = -1;
          let firstNameIdx = -1;
          let fullNameIdx = -1;

          headerRow.forEach((h, idx) => {
            const lowerH = String(h || '').toLowerCase();
            if (lowerH.includes('họ và tên') || lowerH.includes('họ tên')) {
              fullNameIdx = idx;
            } else if (lowerH.includes('họ đệm') || lowerH.includes('họ và chữ đệm') || lowerH === 'họ') {
              lastNameIdx = idx;
            } else if (lowerH.includes('tên')) {
              firstNameIdx = idx;
            }
          });

          if (fullNameIdx !== -1 && row[fullNameIdx]) {
            rowName = String(row[fullNameIdx]).trim();
          } else if (lastNameIdx !== -1 && row[lastNameIdx] !== undefined && firstNameIdx !== -1 && row[firstNameIdx] !== undefined) {
            rowName = `${row[lastNameIdx]} ${row[firstNameIdx]}`.trim();
          } else if (firstNameIdx !== -1 && row[firstNameIdx]) {
            rowName = String(row[firstNameIdx]).trim();
          } else if (row[1] && typeof row[1] === 'string') {
            rowName = row[1];
          }

          const cleanRowName = rowName.toLowerCase().replace(/\s+/g, '');
          const cleanStudentName = student.name.toLowerCase().replace(/\s+/g, '');

          if (!isNaN(sttNum) && student.id === sttNum) {
            matchedRowIdx = r;
            break;
          }
          if (cleanRowName && cleanRowName === cleanStudentName) {
            matchedRowIdx = r;
            break;
          }
        }

        // Nếu quét không khớp, dùng thuộc tính originalRowIdx ban đầu
        if (matchedRowIdx === -1 && student.originalRowIdx !== undefined) {
          matchedRowIdx = student.originalRowIdx;
        }

        // 5. Thực hiện ghi đè dữ liệu vào ô tương ứng
        if (matchedRowIdx !== -1) {
          const cellAddress = XLSX.utils.encode_cell({ r: matchedRowIdx, c: commentColIdx });
          
          if (!worksheet[cellAddress]) {
            worksheet[cellAddress] = { t: 's', v: '' };
          }
          worksheet[cellAddress].v = student.generatedComment;
          worksheet[cellAddress].t = 's';
        }
      });

      // 6. Chuyển đổi Workbook thành mảng byte (ArrayBuffer) và đóng gói thành Blob tải xuống
      const excelBuffer = XLSX.write(originalWorkbook, { bookType: 'xlsx', type: 'array' });

      const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
      const data = new Blob([excelBuffer], { type: EXCEL_TYPE });

      const url = window.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `So_Nhan_Xet_Lop_${(currentClass || '8_5').replace('/', '_')}.xlsx`);
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);

      setSuccessMessage("Đã xuất file Excel hoàn chỉnh và giữ nguyên định dạng gốc!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error("Lỗi quá trình tải file Excel:", error);
      alert("Lỗi xuất file. Hãy mở F12 (Console) để xem chi tiết.");
    }
  };

  const updateStudentComment = (studentIndex: number, value: string) => {
      const newStudents = [...students];
      const student = newStudents[studentIndex];
      
      student.generatedComment = value;
      
      if (commentColIndex !== -1 && student.rawRow) {
          const newRow = [...student.rawRow];
          newRow[commentColIndex] = value;
          student.rawRow = newRow;
      }
      
      setStudents(newStudents);
  };

  const clearList = () => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa dữ liệu bảng điểm lớp ${currentClass || '...'}?`)) {
      setStudents([]);
      setHeaders([]);
      setCommentColIndex(-1);
      setFinalScoreColIndex(-1);
      setAvgScoreColIndex(-1);
      setOriginalWorkbookBase64('');
      setSheetName('');
      setSearchTerm('');
      setError(null);
      setSuccessMessage(null);
      localStorage.removeItem('batch_students_list');
      localStorage.removeItem('batch_headers');
      localStorage.removeItem('batch_comment_col_idx');
      localStorage.removeItem('batch_final_score_col_idx');
      localStorage.removeItem('batch_avg_score_col_idx');
      localStorage.removeItem('batch_original_workbook_base64');
      localStorage.removeItem('batch_sheet_name');
    }
  };

  const filteredStudents = students.filter(student => 
    student.name.toString().toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4 max-w-full mx-auto">
      {/* Control Bar */}
      <div className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl border border-slate-200 shadow-md flex flex-col xl:flex-row gap-4 items-center justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-violet-600 to-fuchsia-600"></div>
        
        <div className="z-10 w-full xl:w-auto">
           <h3 className="text-slate-800 font-display font-bold text-lg flex items-center gap-2">
             <div className="p-2 bg-violet-100 text-violet-700 rounded-xl">
               <FileSpreadsheet size={20} />
             </div>
             Nhận Xét Hàng Loạt (Bảng Điểm Lớp {currentClass || '...'})
           </h3>
           <div className="flex flex-col sm:flex-row gap-2 sm:items-center mt-1 ml-10">
             <p className="text-slate-500 text-xs font-bold">
               {students.length > 0 ? `${students.length} học sinh đã nạp` : 'Chưa có dữ liệu'}
             </p>
             {finalScoreColIndex !== -1 && (
                  <span className="text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">
                      Đã định vị cột Cuối Kỳ
                  </span>
             )}
             {avgScoreColIndex !== -1 && (
                  <span className="text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-bold">
                      Đã định vị cột ĐTBmhk
                  </span>
             )}
             {isBatchRunning && (
                  <span className="text-violet-700 font-bold bg-violet-50 px-2.5 py-0.5 rounded-full text-xs animate-pulse">
                      AI đang viết: {processedCount}/{students.length}
                  </span>
             )}
           </div>
        </div>
        
        <div className="flex flex-wrap gap-2 w-full xl:w-auto z-10 justify-end">
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx, .xls"
            className="hidden"
          />
          
          <button
              onClick={handleDownloadTemplate}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 hover:bg-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
          >
              <Download size={14} /> Tải File Mẫu
          </button>

          {students.length === 0 ? (
             <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:scale-[1.02]"
            >
                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} 
                Tải Bảng Điểm Lên
            </button>
          ) : (
            <>
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isBatchRunning || isLoading}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    Cập nhật File Excel
                </button>

                <button
                    onClick={onOpenCommentBank}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 hover:bg-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm"
                    title="Ngân hàng câu nhận xét mẫu"
                >
                    <Database size={14} className="text-violet-500" /> Ngân hàng câu mẫu
                </button>

                {!isBatchRunning ? (
                    <button
                        onClick={handleBatchGenerate}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md hover:scale-[1.02]"
                    >
                        <Sparkles size={14} /> Chạy AI Hàng Loạt
                    </button>
                ) : (
                    <button
                        onClick={handleStopBatch}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all hover:bg-rose-200"
                    >
                        <StopCircle size={14} /> Dừng Tạo
                    </button>
                )}

                <button
                    onClick={handleExportExcel}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all hover:bg-emerald-100"
                >
                    <Download size={14} /> Xuất File Điền
                </button>

                <button
                    onClick={clearList}
                    disabled={isBatchRunning}
                    className="p-2.5 rounded-xl bg-white text-slate-400 border border-slate-200 hover:text-rose-500 hover:border-rose-200 transition-all"
                    title="Xóa danh sách lớp"
                >
                    <Trash2 size={16} />
                </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {successMessage && !isLoading && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-3 py-2.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} className="text-emerald-500" /> 
            <span>{successMessage}</span>
          </div>
          {students.length > 0 && (
            <button 
              onClick={() => handleExportExcel()}
              className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm flex-shrink-0"
            >
              <Download size={14} /> Tải file Excel về
            </button>
          )}
        </div>
      )}

      {error && !isLoading && (
        <div className="bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="text-rose-500" /> {error}
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm min-h-[350px] flex flex-col relative">
        {!isLoading && students.length > 0 && (
          <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder={`Tìm học sinh lớp ${currentClass || '...'}...`} 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-400 transition-all"
              />
            </div>
            <div className="text-[10px] text-slate-400 font-bold italic">
                * Click trực tiếp vào ô "Nhận xét" để sửa thủ công nếu cần.
            </div>
          </div>
        )}

        {!isLoading && students.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12">
            <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 border border-slate-100 shadow-sm animate-bounce-slow">
              <Table size={32} className="text-slate-300" />
            </div>
            <p className="font-display font-bold text-slate-600 text-base">Bảng Điểm Lớp {currentClass || '...'} Trống</p>
            <p className="mt-1 text-xs text-slate-400 font-medium max-w-xs text-center">
              Nhấn nút <b>Tải File Mẫu</b> để xem cấu trúc mẫu, điền điểm rồi tải lên!
            </p>
          </div>
        ) : !isLoading && (
          <div className="overflow-auto flex-1 max-h-[55vh] w-full text-xs">
            <table className="w-full text-left border-collapse min-w-max">
            <thead>
                <tr className="bg-slate-100 text-slate-600 font-bold sticky top-0 z-10 border-b border-slate-200">
                   <th className="p-2 border-r border-slate-200 w-10 text-center bg-slate-200/50">#</th>
                   {headers.map((header, idx) => (
                       <th 
                        key={idx} 
                        className={`p-2.5 border-r border-slate-200 font-bold whitespace-nowrap px-3 ${
                            idx === commentColIndex ? 'bg-violet-50 text-violet-800 min-w-[300px]' : ''
                        } ${idx === finalScoreColIndex ? 'bg-emerald-50 text-emerald-800 text-center' : ''} ${
                            idx === avgScoreColIndex ? 'bg-blue-50 text-blue-800 text-center' : ''
                        }`}
                       >
                           {header || `Cột ${String.fromCharCode(65 + idx)}`}
                       </th>
                   ))}
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => {
                  const studentIdx = students.indexOf(student);
                  return (
                    <tr 
                        key={student.id} 
                        className="hover:bg-slate-50 transition-colors"
                    >
                        <td className="p-2 border-r border-slate-100 text-center text-slate-400 font-mono bg-slate-50/50">
                            {idx + 1}
                        </td>

                        {headers.map((_, colIdx) => {
                             const cellValue = student.rawRow && student.rawRow[colIdx];
                             const isCommentCol = colIdx === commentColIndex;
                             const isScoreCol = colIdx === finalScoreColIndex;

                             if (isCommentCol) {
                                 return (
                                     <td key={colIdx} className="p-1 border-r border-slate-100 bg-violet-50/5">
                                         <div className="relative flex items-center">
                                            <textarea
                                                className={`w-full bg-white border rounded-lg p-1.5 text-xs focus:ring-2 focus:ring-violet-200 focus:border-violet-400 outline-none resize-y min-h-[40px] font-sans ${
                                                    student.status === 'loading' ? 'animate-pulse bg-slate-50' : 'border-slate-200'
                                                }`}
                                                value={student.generatedComment || cellValue || ''}
                                                onChange={(e) => updateStudentComment(studentIdx, e.target.value)}
                                                placeholder="Nhập nhận xét..."
                                            />
                                            {student.status === 'loading' && (
                                                <Loader2 size={12} className="animate-spin text-violet-500 absolute right-2 top-2" />
                                            )}
                                            {student.status === 'success' && (
                                                <span className="absolute right-2 bottom-2 bg-emerald-100 text-emerald-700 px-1 rounded text-[8px] font-extrabold flex items-center gap-0.5">
                                                   <Check size={8} strokeWidth={3} /> AI
                                                </span>
                                            )}
                                         </div>
                                     </td>
                                 );
                             }

                             return (
                                 <td 
                                    key={colIdx} 
                                    onClick={() => !isCommentCol && onSelectStudent(student)}
                                    className={`p-2.5 border-r border-slate-100 text-slate-700 whitespace-nowrap max-w-[180px] overflow-hidden text-ellipsis cursor-pointer hover:bg-slate-100/30 ${
                                        isScoreCol ? 'font-bold text-emerald-600 bg-emerald-50/10 text-center' : ''
                                    } ${colIdx === avgScoreColIndex ? 'font-bold text-blue-600 bg-blue-50/10 text-center' : ''}`}
                                 >
                                     {cellValue}
                                 </td>
                             );
                        })}
                    </tr>
                  );
                })}
            </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BatchPanel;