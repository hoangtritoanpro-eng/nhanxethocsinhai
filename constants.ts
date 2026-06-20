import { CommentType, ConductGrade } from "./types";

export const STRENGTH_TAGS = [
  "Tư duy logic tốt",
  "Tính toán chính xác",
  "Tiếp thu nhanh phần Đại số",
  "Kỹ năng vẽ hình & chứng minh Hình học tốt",
  "Hăng hái phát biểu xây dựng bài Toán",
  "Trình bày lời giải khoa học & rõ ràng",
  "Nhớ và vận dụng tốt công thức",
  "Giải bài tập trắc nghiệm nhanh & hiệu quả",
  "Tự giác làm đầy đủ bài tập môn Toán",
  "Tinh thần tự học & tìm tòi bài tập nâng cao",
  "Hỗ trợ, giảng giải bài Toán cho bạn bè",
  "Hiểu nhanh các định lý, hệ quả",
  "Kỹ năng bấm máy tính Casio tốt",
  "Cẩn thận trong việc kiểm tra lại bài"
];

export const WEAKNESS_TAGS = [
  "Cần tính toán cẩn thận hơn (dễ sai sót)",
  "Kỹ năng vẽ hình & chứng minh Hình học cần cải thiện",
  "Trình bày lời giải còn sơ sài, nhảy bước",
  "Còn nhầm lẫn các hằng đẳng thức/công thức",
  "Tốc độ làm bài trắc nghiệm còn chậm",
  "Chưa làm đủ bài tập về nhà môn Toán",
  "Còn thụ động, rụt rè không dám hỏi bài",
  "Hay nói chuyện riêng trong giờ học Toán",
  "Thiếu dụng cụ học tập (thước kẻ, compa, máy tính)",
  "Cần chú ý nghe giảng phần lý thuyết",
  "Dễ mất tập trung trong giờ học",
  "Cần phân tích kỹ đề bài trước khi làm"
];

export const COMMENT_TYPES = [
  CommentType.SUBJECT,
  CommentType.CONDUCT,
  CommentType.SEMESTER,
  CommentType.TRANSCRIPT
];

export const CONDUCT_GRADES = [
  ConductGrade.GOOD,
  ConductGrade.FAIR,
  ConductGrade.PASS,
  ConductGrade.FAIL
];