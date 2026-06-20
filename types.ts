export enum CommentType {
  SUBJECT = 'Môn học',
  CONDUCT = 'Rèn luyện',
  SEMESTER = 'Cuối học kỳ',
  TRANSCRIPT = 'Nhận xét học bạ'
}

export enum ConductGrade {
  GOOD = 'Tốt',
  FAIR = 'Khá',
  PASS = 'Đạt',
  FAIL = 'Chưa đạt'
}

export interface StudentData {
  name: string;
  scores: string;
  commentType: CommentType;
  conduct: ConductGrade;
  strengths: string[];
  weaknesses: string[];
}

export interface ImportedStudent {
  id: string | number;
  name: string;
  tx1?: string | number;
  tx2?: string | number;
  tx3?: string | number;
  tx4?: string | number;
  midScore?: string | number;     // Giữa kì
  finalScore?: string | number;   // Cuối kì
  avgScore?: string | number;     // Tổng kết/Trung bình
  generatedComment?: string;      // Nhận xét đã tạo
  status?: 'idle' | 'loading' | 'success' | 'error';
  rawRow?: any;
}

export type GenerationStatus = 'idle' | 'loading' | 'success' | 'error';