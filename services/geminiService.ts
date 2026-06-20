import { GoogleGenAI } from "@google/genai";
import { StudentData, ImportedStudent } from "../types";

const getApiKeyOrThrow = (): string => {
  const key = localStorage.getItem("gemini_api_key");
  if (!key || key.trim() === "") {
    throw new Error("Vui lòng nhập Gemini API Key ở mục Cài đặt (góc trên màn hình) để sử dụng tính năng này!");
  }
  return key.trim();
};

interface CustomCommentBank {
  excellent?: string;
  good?: string;
  fair?: string;
  passed?: string;
  failed?: string;
  excellent_good?: string; // Fallback
}

export const extractScoreFromScoresString = (scoresStr: string): number => {
  if (!scoresStr) return NaN;
  // Try to match "TBM: <number>"
  const tbmMatch = scoresStr.match(/TBM:\s*([0-9.,]+)/i);
  if (tbmMatch) {
    return parseFloat(tbmMatch[1].replace(',', '.'));
  }
  // Try to match "CK: <number>"
  const ckMatch = scoresStr.match(/CK:\s*([0-9.,]+)/i);
  if (ckMatch) {
    return parseFloat(ckMatch[1].replace(',', '.'));
  }
  // Try to match "GK: <number>"
  const gkMatch = scoresStr.match(/GK:\s*([0-9.,]+)/i);
  if (gkMatch) {
    return parseFloat(gkMatch[1].replace(',', '.'));
  }
  // Try to find any float number in the string
  const anyNumberMatch = scoresStr.match(/([0-9]+[.,][0-9]+|[0-9]+)/);
  if (anyNumberMatch) {
    return parseFloat(anyNumberMatch[1].replace(',', '.'));
  }
  return NaN;
};

export const getCustomSystemInstruction = (score: number): { instruction: string; hasCustom: boolean } => {
  try {
    const bankStr = localStorage.getItem("custom_comment_bank");
    if (!bankStr) return { instruction: "", hasCustom: false };
    
    const bank: CustomCommentBank = JSON.parse(bankStr);
    let sample = "";
    
    if (isNaN(score)) {
      return { instruction: "", hasCustom: false };
    }
    
    if (score >= 9.0) {
      sample = bank.excellent || bank.excellent_good || "";
    } else if (score >= 8.0) {
      sample = bank.good || bank.excellent_good || "";
    } else if (score >= 6.5) {
      sample = bank.fair || "";
    } else if (score >= 5.0) {
      sample = bank.passed || "";
    } else {
      sample = bank.failed || "";
    }
    
    if (!sample.trim()) {
      return { instruction: "", hasCustom: false };
    }
    
    const instruction = `Bạn là một giáo viên Toán. Hãy viết 1 lời nhận xét học bạ (khoảng 2-3 câu) cho học sinh này. QUAN TRỌNG: Đây là ngân hàng câu nhận xét mẫu của tôi dành cho mức điểm này: ${sample.trim()}. Nhiệm vụ của bạn là PHÂN TÍCH và BẮT CHƯỚC y hệt văn phong, cấu trúc, cách dùng từ, và độ dài của các mẫu trên. Không sao chép y nguyên, nhưng phải tạo ra một lời nhận xét mới mang đậm phong cách đó.`;
    return { instruction, hasCustom: true };
  } catch (error) {
    console.error("Lỗi khi đọc custom_comment_bank:", error);
    return { instruction: "", hasCustom: false };
  }
};

export const generateTeacherComment = async (data: StudentData, className: string = '8/5'): Promise<string> => {
  try {
    const apiKey = localStorage.getItem("gemini_api_key")?.trim();
    if (!apiKey) {
      throw new Error("Vui lòng nhập Gemini API Key ở mục Cài đặt (góc trên màn hình) để sử dụng tính năng này!");
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const score = extractScoreFromScoresString(data.scores);
    const customInfo = getCustomSystemInstruction(score);
    
    let systemInstruction: string | undefined = undefined;
    let contentsPrompt = "";

    if (customInfo.hasCustom) {
      systemInstruction = customInfo.instruction;
      contentsPrompt = `
        Hãy viết nhận xét môn Toán cho học sinh sau:
        - Họ và tên: ${data.name}
        - Loại nhận xét: ${data.commentType}
        - Điểm số/Ghi chú kiểm tra Toán: ${data.scores}
        - Hạnh kiểm: ${data.conduct}
        - Ưu điểm môn Toán (phẩm chất/năng lực): ${data.strengths.join(', ')}
        - Nhược điểm/Cần cải thiện môn Toán: ${data.weaknesses.join(', ')}

        Yêu cầu bắt buộc:
        1. Tuyệt đối KHÔNG viết câu cụt, câu thiếu chủ ngữ. Bắt đầu câu trực tiếp bằng tên học sinh (Em ${data.name}) hoặc đại từ "Em".
        2. Xưng hô: chỉ gọi học sinh là "Em" và xưng "Thầy/Cô".
        3. CHỈ TRẢ VỀ duy nhất nội dung nhận xét. Không bao gồm lời chào, lời dẫn hoặc tiêu đề phụ.
      `;
    } else {
      contentsPrompt = `
        Bạn là giáo viên dạy môn Toán lớp ${className} tại trường THCS, viết nhận xét học bạ cuối năm hoặc học kỳ cho học sinh theo thông tư 22 của Bộ GD&ĐT Việt Nam.
        
        Hãy viết một nhận xét chi tiết, thấu cảm, văn phong sư phạm nghiêm túc nhưng mang tính khích lệ về tình hình học tập môn Toán (gồm Đại số & Hình học lớp 8) cho học sinh sau:
        
        Thông tin học sinh:
        - Họ và tên: ${data.name}
        - Loại nhận xét: ${data.commentType}
        - Điểm số/Ghi chú kiểm tra Toán: ${data.scores}
        - Hạnh kiểm: ${data.conduct}
        - Ưu điểm môn Toán (phẩm chất/năng lực): ${data.strengths.join(', ')}
        - Nhược điểm/Cần cải thiện môn Toán: ${data.weaknesses.join(', ')}
        
        Yêu cầu về văn phong và nội dung môn Toán lớp ${className}:
        1. **Cấu trúc câu hoàn chỉnh:** Tuyệt đối KHÔNG viết câu cụt, câu thiếu chủ ngữ. Bắt đầu câu trực tiếp bằng tên học sinh (Em ${data.name}) hoặc đại từ "Em".
        2. **Nội dung chuyên môn Toán:** Liên hệ cụ thể đến năng lực Đại số (biến đổi đa thức, hằng đẳng thức, tính toán...) hoặc Hình học lớp 8 (chứng minh tam giác đồng dạng, định lý Thalès, tứ giác...) dựa trên các ưu/nhược điểm đã chọn.
        3. **Định dạng:** Sử dụng Markdown (in đậm) cho các ưu điểm hoặc kỹ năng quan trọng của học sinh.
        4. **Xưng hô:** Thầy/Cô và Em (trực tiếp nhận xét về học sinh).
        
        Yêu cầu về đầu ra:
        - CHỈ TRẢ VỀ duy nhất nội dung nhận xét.
        - KHÔNG bao gồm lời chào, lời dẫn hoặc tiêu đề phụ (như "Nhận xét của giáo viên:", "Chào thầy cô...", v.v.).
        - Bắt đầu đoạn văn trực tiếp bằng tên học sinh hoặc đại từ "Em".
      `;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contentsPrompt,
      config: {
        systemInstruction,
        temperature: 0.6,
        topK: 40,
        topP: 0.95,
      }
    });

    return response.text || "Không thể tạo nội dung. Vui lòng thử lại.";
  } catch (error) {
    console.error("Lỗi kết nối Gemini API (generateTeacherComment):", error);
    throw new Error(error instanceof Error ? error.message : "Đã có lỗi xảy ra khi kết nối với Gemini. Vui lòng kiểm tra lại API Key.");
  }
};

export const generateCompactComment = async (currentComment: string, data: StudentData, className: string = '8/5'): Promise<string> => {
  try {
    const apiKey = localStorage.getItem("gemini_api_key")?.trim();
    if (!apiKey) {
      throw new Error("Vui lòng nhập Gemini API Key ở mục Cài đặt (góc trên màn hình) để sử dụng tính năng này!");
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
      Nhiệm vụ: Viết lại lời nhận xét môn Toán lớp 8 dưới đây thành một phiên bản ngắn gọn, súc tích (khoảng 2-3 câu ngắn) để giáo viên nhập trực tiếp vào hệ thống sổ liên lạc điện tử (vnEdu/Smart School).
      
      Yêu cầu bắt buộc:
      1. Câu văn đầy đủ chủ ngữ ("Em" hoặc tên học sinh) và vị ngữ.
      2. Nêu rõ ưu điểm chính và điểm cần khắc phục trong học Toán lớp ${className}.
      3. KHÔNG sử dụng định dạng in đậm Markdown, dấu hoa thị hay ký tự đặc biệt.
      4. CHỈ trả về nội dung nhận xét ngắn gọn, không có lời dẫn.
      
      Nhận xét gốc: "${currentComment}"
      Thông tin học sinh: ${data.name} - Hạnh kiểm: ${data.conduct}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { temperature: 0.4 }
    });

    return response.text || "Không thể rút gọn nội dung.";
  } catch (error) {
    console.error("Lỗi kết nối Gemini API (generateCompactComment):", error);
    throw new Error(error instanceof Error ? error.message : "Lỗi khi rút gọn nhận xét.");
  }
};

export const generateBatchStudentComment = async (student: ImportedStudent, className: string = '8/5'): Promise<string> => {
  const apiKey = getApiKeyOrThrow();
  
  // Parse average score
  const scoreVal = student.avgScore !== undefined && student.avgScore !== null ? student.avgScore : student.finalScore;
  const score = typeof scoreVal === 'string' ? parseFloat(scoreVal.replace(',', '.')) : parseFloat(scoreVal as any);

  const customInfo = getCustomSystemInstruction(score);
  let groupSystemPrompt = '';

  if (customInfo.hasCustom) {
    groupSystemPrompt = customInfo.instruction;
  } else {
    // Set up dynamic System Prompt based on classification of avgScore (TBM / ĐTBmhk)
    const baseSystemPrompt = `Bạn là giáo viên Toán. Dựa vào mức điểm trung bình của học sinh, hãy viết MỘT lời nhận xét học bạ ngắn gọn, súc tích (khoảng 2-3 câu). Tuyệt đối không xưng tôi, chỉ gọi là 'Em'. Dưới đây là các câu văn mẫu để bạn học hỏi văn phong, từ vựng và cấu trúc. Yêu cầu: KHÔNG sao chép y nguyên mẫu, mà hãy tham khảo để viết ra những lời nhận xét mới, đa dạng, tự nhiên và phù hợp với học sinh đạt mức điểm này:\n\n`;

    if (!isNaN(score)) {
      if (score >= 9.0) {
        groupSystemPrompt = baseSystemPrompt + `Nếu Điểm 9.0 - 10.0 (Xuất sắc): Tham khảo các ý: học tập xuất sắc, tự giác, hoàn thành tốt bài tập, đạo đức tác phong tốt, gương mẫu, tư duy logic, sáng tạo... (Tham khảo mẫu: Em học tập xuất sắc, luôn tự giác... / Em học tập tự giác, chăm chỉ và có tinh thần trách nhiệm cao...)`;
      } else if (score >= 8.0) {
        groupSystemPrompt = baseSystemPrompt + `Nếu Điểm 8.0 - 8.9 (Giỏi): Tham khảo các ý: năng lực học tập tốt, tư duy tốt, chăm chỉ, trách nhiệm, tích cực xây dựng bài, nghiêm túc...`;
      } else if (score >= 6.5) {
        groupSystemPrompt = baseSystemPrompt + `Nếu Điểm 6.5 - 7.9 (Khá): Tham khảo các ý: tự giác, chăm chỉ, hoàn thành bài tập, cần rèn thêm kỹ năng trình bày, chú ý tính toán cẩn thận hơn...`;
      } else {
        groupSystemPrompt = baseSystemPrompt + `Nếu Điểm 5.0 - 6.4 (Đạt): Tham khảo các ý: lễ phép, có ý thức kỷ luật, cần chú ý tính toán cẩn thận, trình bày bài khoa học, phát huy tinh thần tự học để tiến bộ hơn...`;
      }
    } else {
      // Default fallback
      groupSystemPrompt = baseSystemPrompt + `Nếu Điểm 5.0 - 6.4 (Đạt): Tham khảo các ý: lễ phép, có ý thức kỷ luật, cần chú ý tính toán cẩn thận, trình bày bài khoa học, phát huy tinh thần tự học để tiến bộ hơn...`;
    }
  }

  // Construct User Prompt
  const userPrompt = `Học sinh: ${student.name}, Điểm trung bình (ĐTBmhk): ${!isNaN(score) ? score.toFixed(1) : 'N/A'}`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: userPrompt,
      config: { 
        systemInstruction: groupSystemPrompt,
        temperature: 0.6,
      }
    });

    return response.text?.trim() || "Chưa có nhận xét.";
  } catch (error) {
    console.error(error);
    return "Lỗi tạo nhận xét.";
  }
};