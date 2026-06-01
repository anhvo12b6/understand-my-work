const Groq = require('groq-sdk');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const buildPrompt = (task) => {
    const due = task.due_date
        ? `Deadline: ${new Date(task.due_date).toLocaleDateString('vi-VN')}`
        : 'Không có deadline cụ thể';

    return `Bạn là một chuyên gia quản lý công việc và tư vấn năng suất hàng đầu. 
Hãy phân tích chi tiết và chuyên sâu công việc sau, đưa ra hướng dẫn thực hiện cụ thể nhất có thể.

THÔNG TIN CÔNG VIỆC:
- Tiêu đề: ${task.title}
- Mô tả: ${task.description || 'Không có mô tả'}
- Độ ưu tiên: ${task.priority}
- ${due}

YÊU CẦU PHÂN TÍCH:
1. Hiểu rõ bản chất công việc, mục tiêu cần đạt được
2. Chia nhỏ thành các bước hành động cụ thể, có thể thực hiện ngay
3. Mỗi bước phải rõ ràng, ai đọc cũng hiểu cần làm gì
4. Dự đoán các khó khăn thực tế có thể gặp phải
5. Đưa ra lời khuyên từ kinh nghiệm thực tế
6. ĐẶC BIỆT: Nếu công việc này cần học kiến thức, kỹ năng, công nghệ, ngôn ngữ lập trình hoặc công cụ mới (ví dụ: học lập trình Python, tìm hiểu Figma, học Vue 3, làm quen với Docker, v.v.), hãy cung cấp danh sách từ 2-4 tài liệu học tập, giáo trình tham khảo hoặc liên kết tài liệu trực tuyến (URL) uy tín nhất (ví dụ: trang chủ công nghệ đó, khóa học miễn phí phổ biến, tài liệu MDN, v.v.) để hỗ trợ đắc lực cho người dùng.

TRẢ VỀ JSON THUẦN TÚY (không markdown, không backtick):
{
  "summary": "Phân tích tổng quan về công việc này: mục tiêu, tầm quan trọng và cách tiếp cận tốt nhất (3-4 câu)",
  "steps": [
    "Bước 1: [Tên bước] — [Mô tả chi tiết cần làm gì, làm như thế nào, công cụ/tài nguyên cần dùng]",
    "Bước 2: [Tên bước] — [Mô tả chi tiết]",
    "Bước 3: [Tên bước] — [Mô tả chi tiết]",
    "Bước 4: [Tên bước] — [Mô tả chi tiết]",
    "Bước 5: [Tên bước] — [Mô tả chi tiết]"
  ],
  "estimated_hours": <số giờ thực tế cần để hoàn thành, tính cả thời gian chuẩn bị>,
  "risks": [
    "Rủi ro 1: [Tên rủi ro] — [Cách phòng tránh hoặc xử lý khi gặp phải]",
    "Rủi ro 2: [Tên rủi ro] — [Cách phòng tránh hoặc xử lý]",
    "Rủi ro 3: [Tên rủi ro] — [Cách phòng tránh hoặc xử lý]"
  ],
  "tips": "Lời khuyên thực tế từ kinh nghiệm: cách tiếp cận hiệu quả nhất, những điều nên và không nên làm, mẹo để hoàn thành nhanh và chất lượng cao (4-5 câu)",
  "resources": [
    {
      "title": "Tên tài liệu/khóa học/trang hướng dẫn (ví dụ: Tài liệu hướng dẫn Vue.js chính thức)",
      "url": "Đường link URL trực tuyến uy tín (ví dụ: https://vuejs.org/)",
      "description": "Mô tả ngắn gọn về tài liệu này và lợi ích của nó (1-2 câu)"
    }
  ]
}

Lưu ý quan trọng:
- steps: tối thiểu 5 bước, tối đa 7 bước, MỖI BƯỚC phải đủ chi tiết để người mới cũng làm được
- risks: đúng 3 rủi ro, kèm cách xử lý cụ thể
- resources: chỉ cung cấp khi thực sự hữu ích hoặc khi task yêu cầu kỹ năng mới. Nếu không có tài liệu cụ thể nào liên quan, có thể trả về mảng rỗng []. URL phải hoạt động được và trỏ tới nguồn tài liệu chính thống, uy tín.
- Toàn bộ trả lời bằng tiếng Việt
- Không được trả về text thừa ngoài JSON`;
};

const analyzeTask = async (task) => {
    const response = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        messages: [
            {
                role: 'user',
                content: buildPrompt(task),
            },
        ],
        temperature: 0.7,
        max_tokens: 1024,
    });

    const rawText = response.choices[0]?.message?.content || '';

    // Xóa markdown nếu model tự thêm vào
    const cleaned = rawText
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();

    try {
        const data = JSON.parse(cleaned);
        const steps = data.steps || [];
        return {
            summary:         data.summary || '',
            steps_json:      JSON.stringify(steps),
            estimated_hours: data.estimated_hours || null,
            risks_json:      JSON.stringify(data.risks || []),
            tips:            data.tips || null,
            resources_json:  JSON.stringify(data.resources || []),
            subtasks_json:   JSON.stringify(steps.map(step => ({ text: step, done: false }))),
        };
    } catch (err) {
        console.error('[AI] Parse lỗi:', err.message);
        return {
            summary:         'Không thể phân tích tự động.',
            steps_json:      JSON.stringify([]),
            estimated_hours: null,
            risks_json:      JSON.stringify([]),
            tips:            null,
            resources_json:  JSON.stringify([]),
            subtasks_json:   JSON.stringify([]),
        };
    }
};

const generatePerformanceReport = async (tasks) => {
    const completed = tasks.filter(t => t.status === 'done');
    const pending = tasks.filter(t => t.status !== 'done');
    
    const prompt = `Bạn là một chuyên gia huấn luyện hiệu suất và quản lý thời gian cá nhân hàng đầu.
Dưới đây là danh sách công việc hiện tại của người dùng:
- Đã hoàn thành: ${completed.length} task (${completed.map(t => `- ${t.title} (${t.Project ? t.Project.name : 'Không dự án'}, Độ ưu tiên: ${t.priority}, Thời gian tập trung: ${Math.round(t.focus_duration/60)} phút)`).join('\n')})
- Đang chờ xử lý: ${pending.length} task (${pending.map(t => `- ${t.title} (Độ ưu tiên: ${t.priority}, Deadline: ${t.due_date || 'Không'})`).join('\n')})

Hãy phân tích dữ liệu trên và đưa ra đánh giá hiệu suất năng suất cá nhân trong tuần qua bằng tiếng Việt.
Yêu cầu trả về định dạng JSON thuần túy (không markdown, không backtick):
{
  "summary": "Đánh giá chung về nỗ lực và tiến độ của người dùng (3-4 câu). Hãy động viên tinh thần họ một cách tích cực.",
  "insights": [
    "Phân tích sâu 1 (ví dụ: thế mạnh, dự án được tập trung nhiều nhất, hiệu quả Pomodoro)",
    "Phân tích sâu 2 (ví dụ: điểm nghẽn, các task khẩn cấp chưa hoàn thành)"
  ],
  "recommendations": [
    "Lời khuyên cụ thể 1 để tối ưu thời gian làm việc",
    "Lời khuyên cụ thể 2 để hoàn thành task hiệu quả hơn"
  ]
}`;

    try {
        const response = await groq.chat.completions.create({
            model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1024,
        });

        const rawText = response.choices[0]?.message?.content || '';
        const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
    } catch (err) {
        console.error('[AI Report] Lỗi:', err.message);
        return {
            summary: "Hiện chưa có đủ dữ liệu để phân tích chi tiết hiệu suất tuần của bạn.",
            insights: ["Hãy tích cực hoàn thành thêm nhiều công việc và thực hiện Pomodoro để AI phân tích chính xác."],
            recommendations: ["Lên kế hoạch rõ ràng và đặt deadline cho các task sắp tới."]
        };
    }
};

const generateDailySchedule = async (tasks) => {
    if (tasks.length === 0) {
        return {
            explanation: "Hôm nay bạn không có task nào đang chờ xử lý. Hãy tạo task mới hoặc tận hưởng thời gian nghỉ ngơi nhé!",
            schedule: []
        };
    }
    
    const prompt = `Bạn là một chuyên gia quản lý thời gian hàng đầu thế giới (áp dụng phương pháp Time Blocking và Eat That Frog).
Dưới đây là danh sách công việc cần làm hôm nay của người dùng:
${tasks.map(t => `- ${t.title} (Độ ưu tiên: ${t.priority}, Dự kiến: ${t.AiAnalysis ? t.AiAnalysis.estimated_hours : '1-2'} giờ)`).join('\n')}

Hãy sắp xếp các công việc này thành một lịch trình làm việc tối ưu theo thời gian trong ngày hôm nay (bắt đầu từ 08:30 sáng).
Quy tắc sắp xếp:
- Việc quan trọng nhất, khó nhất (độ ưu tiên cao, tốn thời gian) xếp vào đầu ngày (buổi sáng từ 08:30 - 11:30) khi năng lượng cao nhất.
- Việc nhẹ nhàng, thủ tục, kiểm tra thư từ xếp vào cuối buổi sáng hoặc đầu chiều.
- Các việc vừa phải xếp tiếp theo. Xen kẽ các khoảng nghỉ ngắn.
- Ước tính khoảng thời gian cụ thể (Time Blocking).

Trả về định dạng JSON thuần túy (không markdown, không backtick):
{
  "explanation": "Lý giải ngắn gọn tại sao lịch trình này được thiết lập tối ưu cho năng lượng của họ hôm nay (2-3 câu).",
  "schedule": [
    {
      "time": "08:30 - 10:00",
      "task_title": "Tên công việc chính xác từ danh sách",
      "reason": "Mẹo nhỏ thực hiện việc này hiệu quả trong khung giờ này (1 câu)"
    }
  ]
}`;

    try {
        const response = await groq.chat.completions.create({
            model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 1024,
        });

        const rawText = response.choices[0]?.message?.content || '';
        const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
    } catch (err) {
        console.error('[AI Scheduler] Lỗi:', err.message);
        return {
            explanation: "Không thể sắp xếp tự động tại thời điểm này. Vui lòng thử lại sau.",
            schedule: []
        };
    }
};

module.exports = { analyzeTask, generatePerformanceReport, generateDailySchedule };