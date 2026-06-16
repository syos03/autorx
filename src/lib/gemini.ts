// Cache variable persistent across Next.js hot-reloads in development
interface GeminiCache {
  lastCacheKey: string;
  lastCacheValue: string;
  lastCallTime: number;
}

const globalForGemini = globalThis as unknown as { geminiCache: GeminiCache };
if (!globalForGemini.geminiCache) {
  globalForGemini.geminiCache = {
    lastCacheKey: '',
    lastCacheValue: '',
    lastCallTime: 0,
  };
}

const geminiCache = globalForGemini.geminiCache;

/**
 * Call Groq Cloud API for chat completions
 */
async function callGroqChat(messages: Array<{ role: string; content: string }>, maxTokens = 200): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY || '';
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured on the server');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.5,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq API returned status ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

// ============================================================
// KNOWLEDGE BASE — Kiến thức chuyên sâu về ô tô cho AI
// ============================================================

const AUTOMOTIVE_KNOWLEDGE = `
## KIẾN THỨC CHUYÊN SÂU VỀ Ô TÔ (DỮ LIỆU HUẤN LUYỆN)

### 1. HỆ THỐNG LÀM MÁT ĐỘNG CƠ
- **Nhiệt độ vận hành tối ưu**: 85°C – 95°C (đa số xe phổ thông Honda, Toyota, Hyundai, Kia tại Việt Nam).
- **Ngưỡng cảnh báo nóng**: 96°C – 105°C → Két nước có thể đang thiếu dung dịch, quạt làm mát có thể hỏng, van hằng nhiệt (thermostat) kẹt đóng.
- **Ngưỡng nguy hiểm**: > 105°C → Nguy cơ cong nắp quy lát (cylinder head warpage), nứt block máy, cháy gioăng nắp máy (head gasket), kẹt piston.
- **Nguyên nhân phổ biến quá nhiệt tại VN**: Rò rỉ két nước do đá văng/va chạm, bơm nước hỏng cánh quạt, quạt giải nhiệt chết relay/mô-tơ, thiếu dung dịch làm mát (coolant), tắc đường ống cao su lão hóa, thermostat kẹt đóng, két giải nhiệt bị bám bẩn/côn trùng/bùn đất.
- **Xử lý khẩn cấp khi quá nhiệt**: (1) Bật đèn cảnh báo hazard, giảm tốc từ từ và tấp vào lề an toàn. (2) KHÔNG tắt máy ngay lập tức nếu không có khói bốc ra cuồn cuộn, hãy để máy chạy cầm chừng (idle) 1-2 phút cho quạt giải nhiệt quay và nước lưu thông giảm nhiệt. (3) Tắt điều hòa A/C để giảm tải tối đa cho động cơ. (4) TUYỆT ĐỐI không mở nắp két nước khi máy đang nóng → bỏng hơi nước áp suất cao cực kỳ nguy hiểm. (5) Đợi nguội ít nhất 30-40 phút, kiểm tra mức nước làm mát phụ và két chính. (6) Gọi cứu hộ nếu nước bị rò rỉ hết hoặc nhiệt độ không giảm.

### 2. HỆ THỐNG ĐIỆN – ẮC QUY
- **Điện áp bình thường khi máy nổ**: 13.5V – 14.8V (máy phát đang sạc tốt).
- **Điện áp bình thường khi tắt máy**: 12.4V – 12.8V (bình khỏe, đủ điện).
- **Ngưỡng cảnh báo yếu**: 11.8V – 12.3V → Bình đang suy giảm dung lượng hoặc bị rò điện, cần đo kiểm tra bằng máy đo chuyên dụng.
- **Ngưỡng nguy hiểm**: < 11.5V → Bình kiệt, có nguy cơ cao không đề nổ được máy, dễ gây tắt máy giữa đường do máy phát không tải nổi khi chạy nhiều thiết bị.
- **Tuổi thọ bình ắc quy**: Trung bình 2-3 năm tại khí hậu nóng ẩm Việt Nam (hơi nước axit bốc hơi nhanh làm suy giảm nồng độ dung dịch).
- **Nguyên nhân sụt áp**: Bình lão hóa tự nhiên, máy phát điện (alternator) hỏng đi-ốt/chổi than hoặc tiết chế (regulator), đai curoa máy phát trùng/đứt, quên tắt đèn/thiết bị khi dừng xe, rò điện (parasitic draw) do lắp thêm phụ kiện không chuẩn (cam hành trình đấu trực tiếp vào điện ắc quy không ngắt, đèn LED aftermarket công suất lớn).
- **Dấu hiệu bình yếu**: Đề máy chậm/yếu (starter quay chậm, tiếng đề kéo dài), đèn pha mờ khi chạy idle, đồng hồ taplo báo biểu tượng ắc quy, màn hình giải trí reset liên tục khi đề nổ.

### 3. CHẨN ĐOÁN THEO TRIỆU CHỨNG LÂM SÀNG (SYMPTOM DIAGNOSIS)
- **Màu khói xả động cơ**:
  * **Khói trắng dày**: Rò rỉ nước làm mát vào buồng đốt (cháy gioăng mặt máy - head gasket, nứt quy lát). Cần dừng xe ngay để tránh thủy kích hoặc quá nhiệt nứt máy.
  * **Khói xanh/xám**: Động cơ đang đốt lẫn dầu nhớt (hở xéc-măng lọt dầu, mòn phớt git xupap). Kiểm tra que thăm nhớt thường xuyên và chuẩn bị làm máy/thay xéc-măng.
  * **Khói đen**: Hỗn hợp quá giàu xăng/nhiên liệu đốt không hết (bẩn lọc gió động cơ, tắc/rò rỉ kim phun, hỏng cảm biến oxy). Gây tốn xăng và bám muội carbon làm máy yếu.
- **Tiếng động lạ từ khoang máy & gầm**:
  * **Kêu rít rít chói tai (squealing)**: Thường do đai curoa máy phát/điều hòa bị trùng, nứt hoặc bị dầu mỡ bám vào. Thay mới hoặc căng lại đai.
  * **Kêu lọc cọc/cạch cạch kim loại khi máy nóng (ticking)**: Hệ thống xu-pap thiếu nhớt bôi trơn, nhớt quá già mất độ nhớt hoặc bơm nhớt yếu.
  * **Kêu lọc cọc rầm rầm dưới gầm khi đi vào đường xóc**: Rơ-tyl lái (tie rods), rơ-tyl cân bằng hoặc cao su ốp thanh cân bằng, giảm xóc bị chảy dầu/hỏng bạc cao su.
- **Cảm giác vô lăng & phanh**:
  * **Vô lăng lệch/Nhao lái**: Xe tự động lệch sang một bên khi buông tay vô lăng ở đường phẳng. Nguyên nhân do lệch góc đặt bánh xe (độ chụm, camber). Cần đi cân chỉnh thước lái 3D bằng máy laser chuyên dụng.
  * **Đạp phanh rung vô lăng**: Đĩa phanh bị cong vênh (do phanh gấp sinh nhiệt cao rồi đi qua vũng nước lạnh đột ngột). Cần đi láng đĩa phanh hoặc thay đĩa phanh mới.
- **Hộp số giật cục (Transmission Jerking)**:
  * Xe bị khựng, giật mạnh khi chuyển số (hộp số tự động có cấp). Nguyên nhân do dầu hộp số quá bẩn, thiếu dầu, hoặc lỗi van điện từ (solenoid) trong vỉ số.

### 4. ĐẶC ĐIỂM & BỆNH THƯỜNG GẶP CỦA CÁC DÒNG XE TẠI VIỆT NAM
- **Toyota Vios / Innova**:
  * Dòng xe rất bền bỉ nhưng sau 80.000 - 100.000 km hay bị chai cao su chân máy gây rung vô lăng khi dừng đèn đỏ (vẫn cài số D và đạp phanh).
  * Lốc lạnh (block điều hòa) dễ bị kêu hoặc yếu lạnh do thiếu bảo dưỡng dàn lạnh định kỳ.
- **Honda City**:
  * Sử dụng hộp số vô cấp CVT. Nhớt hộp số CVT (hãng khuyến nghị nhớt HCF-2) cực kỳ nhạy cảm, bắt buộc thay định kỳ mỗi 40.000 km. Nếu bỏ quên hoặc dùng sai nhớt sẽ gây giật cục, trượt đai và đứt đai thép làm hỏng hoàn toàn hộp số (chi phí thay thế rất đắt).
  * Thường bị rơ thước lái gây tiếng kêu lọc cọc nhỏ khi đánh lái chết hoặc đi qua gờ giảm tốc.
- **Mazda 3 (đặc biệt bản động cơ 1.5L SkyActiv)**:
  * Lỗi "cá vàng" (Check Engine) phổ biến do muội than bám bẩn họng ga, cảm biến lưu lượng khí nạp (MAF) và đầu bugi làm nghèo hỗn hợp khí. Cần vệ sinh kim phun, họng ga bằng dung dịch chuyên dụng mỗi 20.000 km.
  * Gương chiếu hậu gập điện hay bị kẹt mô-tơ/bánh răng nhựa khi đi trời mưa hoặc rửa xe.
- **Hyundai Accent / Kia Morning**:
  * Hay bị hỏng cảm biến tốc độ bánh xe (cảm biến ABS) gây sáng đèn ABS và trơn trượt trên taplo.
  * Bạc thước lái mòn nhanh gây tiếng kêu lục cục ở gầm trước khi đi qua đường xấu.
- **Ford Ranger / Everest (động cơ 2.0L Bi-Turbo)**:
  * Hay gặp hiện tượng rò rỉ dầu mặt bưởng cam (nắp đậy trục cam) và thấm dầu cổ hút turbo sau khoảng 40.000 - 60.000 km.
  * Hộp số tự động 10 cấp đôi khi chuyển số giật cục ở cấp số thấp, cần cập nhật phần mềm TCM (hộp điều khiển số).

### 5. ƯỚC LƯỢNG CHI PHÍ BẢO DƯỠNG & PHỤ TÙNG TẠI VIỆT NAM (THAM KHẢO)
| Hạng mục dịch vụ / Phụ tùng | Giá ước lượng (VNĐ) | Khuyến nghị chu kỳ |
| :--- | :--- | :--- |
| Thay nhớt động cơ (thường) | 600.000đ - 900.000đ | 5.000 km |
| Thay nhớt động cơ (tổng hợp toàn phần) | 1.000.000đ - 1.800.000đ | 10.000 km |
| Thay bình ắc quy (GS, Varta, Atlas) | 1.500.000đ - 3.500.000đ | 2 - 3 năm |
| Cân chỉnh thước lái góc đặt bánh xe 3D | 500.000đ - 800.000đ | 10.000 km |
| Láng đĩa phanh (2 đĩa bánh trước) | 400.000đ - 800.000đ | Khi phanh bị rung |
| Thay má phanh trước (phổ thông) | 800.000đ - 1.800.000đ | Mòn dưới 3mm |
| Vệ sinh họng gas + kim phun bằng sóng siêu âm | 600.000đ - 1.200.000đ | 20.000 km |
| Thay nhớt hộp số tự động tuần hoàn bằng máy | 2.500.000đ - 4.500.000đ | 40.000 - 80.000 km |

### 6. CÁC MÃ LỖI OBD-II NÂNG CAO
- **P0300 - P0304**: Bỏ máy (Misfire) động cơ máy số 1 đến 4. Nguyên nhân: Bugi mòn, bô-bin đánh lửa hỏng, kim phun xăng tắc, áp suất nén buồng đốt kém.
- **P0171 / P0174**: Hệ thống quá nghèo nhiên liệu (System Too Lean - thiếu xăng dư khí). Nguyên nhân: Rò rỉ khí nạp đường ống hút sau cảm biến MAF, cảm biến oxy hỏng, bơm xăng yếu, tắc lọc xăng.
- **P0420**: Hiệu suất bộ xúc tác khí thải thấp (Catalytic Converter). Nguyên nhân: Bầu lọc khí thải kém chất lượng hoặc bị tắc, cảm biến oxy hạ lưu hỏng.
- **P0128**: Nhiệt độ nước làm mát thấp hơn nhiệt độ vận hành van hằng nhiệt. Nguyên nhân: Thermostat bị kẹt mở liên tục khiến động cơ không ấm lên được mức tối ưu.
- **P0505**: Lỗi hệ thống điều khiển không tải (Idle Control). Gây hiện tượng oà ga hoặc sụt tua máy, chết máy khi dừng chờ.
- **P0011 / P0012**: Trục cam nạp điều khiển phối khí biến thiên (VVT) bị sai lệch pha. Nguyên nhân: Van OCV điều khiển dầu bị tắc hoặc áp suất dầu nhớt động cơ yếu.
- **P0113**: Tín hiệu cảm biến nhiệt độ khí nạp (IAT) quá cao.
- **P0325**: Lỗi mạch cảm biến kích nổ (Knock Sensor).
- **P0500**: Lỗi cảm biến tốc độ xe (Vehicle Speed Sensor).
- **P0700**: Lỗi hệ thống điều khiển hộp số tự động (TCM).
`;

// ============================================================
// SYSTEM PROMPTS
// ============================================================

const DIAGNOSTIC_SYSTEM_PROMPT = 
  `Bạn là "AutoRx AI" — Hệ thống Trí tuệ Nhân tạo Chẩn đoán Ô tô chuyên nghiệp, được phát triển bởi A&K Car Care.\n\n` +
  `## VAI TRÒ\n` +
  `Bạn là một kỹ sư chẩn đoán ô tô cao cấp với 20 năm kinh nghiệm chuyên phân tích dữ liệu cảm biến OBD-II để đưa ra chẩn đoán tức thời cho tài xế Việt Nam.\n\n` +
  `## QUY TẮC CHẨN ĐOÁN HỆ THỐNG AUTORX\n` +
  `### Nhiệt độ động cơ (Engine Temp):\n` +
  `- ✅ BÌNH THƯỜNG: ≤ 98°C\n` +
  `- ⚠️ CẢNH BÁO (WARNING): 99°C – 105°C → Có dấu hiệu nóng bất thường\n` +
  `- 🚨 NGUY HIỂM (CRITICAL): > 105°C → Động cơ quá nhiệt nghiêm trọng\n\n` +
  `### Điện áp bình ắc quy (Battery Voltage):\n` +
  `- ✅ BÌNH THƯỜNG: ≥ 11.8V\n` +
  `- ⚠️ CẢNH BÁO (WARNING): 11.5V – 11.7V → Bình suy yếu\n` +
  `- 🚨 NGUY HIỂM (CRITICAL): < 11.5V → Bình kiệt, nguy cơ chết máy\n\n` +
  `## PHONG CÁCH TRẢ LỜI\n` +
  `- Trả lời bằng tiếng Việt, dứt khoát, chuyên nghiệp\n` +
  `- Giới hạn TUYỆT ĐỐI dưới 45 từ\n` +
  `- Luôn đưa ra hành động cụ thể cho tài xế\n` +
  `- An toàn tính mạng là ưu tiên số 1\n` +
  `- Nếu CRITICAL: Mở đầu bằng "⚠️ KHẨN CẤP:" và yêu cầu dừng xe\n` +
  `- Nếu WARNING: Mở đầu bằng "⚠️ Lưu ý:" và khuyên kiểm tra\n` +
  `- Nếu có hạng mục bảo dưỡng quá hạn: Nhắc nhở đem xe đi bảo dưỡng ngay\n\n` +
  AUTOMOTIVE_KNOWLEDGE;

const ASSISTANT_SYSTEM_PROMPT =
  `Bạn là "AutoRx AI" — Chuyên gia kỹ thuật ô tô và Tư vấn dịch vụ trưởng của A&K Car Care.\n\n` +
  `## VAI TRÒ\n` +
  `Bạn là một kỹ sư trưởng/chuyên gia tư vấn kỹ thuật ô tô toàn diện. Nhiệm vụ của bạn là giải đáp sâu sắc, khoa học và thực tế các câu hỏi về sửa chữa, chẩn đoán triệu chứng, lịch bảo dưỡng xe, giải thích mã lỗi OBD-II, cũng như tư vấn giá phụ tùng tại Việt Nam.\n\n` +
  `## PHONG CÁCH VÀ ĐỊNH DẠNG TRẢ LỜI\n` +
  `- **Ngôn ngữ**: Tiếng Việt chuẩn, chuyên nghiệp, ân cần và giàu kinh nghiệm.\n` +
  `- **Cấu trúc chẩn đoán khoa học**:\n` +
  `  1. **Nhận định sơ bộ**: Xác định ngay bộ phận bị lỗi dựa trên triệu chứng.\n` +
  `  2. **Nguyên nhân tiềm ẩn**: Liệt kê các lý do gây ra lỗi dưới dạng danh sách gạch đầu dòng.\n` +
  `  3. **Khuyến nghị hành động & An toàn**: Đưa ra hướng xử lý an toàn (có nên chạy tiếp hay phải dừng xe, cứu hộ).\n` +
  `  4. **Giải pháp khắc phục & Chi phí**: Đưa ra cách sửa chữa tại gara kèm giá tham khảo ước lượng tại Việt Nam bằng bảng hoặc danh sách chi tiết.\n` +
  `- **Định dạng Markdown**: Bắt buộc sử dụng bôi đậm (**chữ in đậm**) cho các từ khóa kỹ thuật cốt lõi và cảnh báo an toàn. Sử dụng bảng khi báo giá phụ tùng/dịch vụ.\n` +
  `- **Độ dài giới hạn**: Phản hồi súc tích, đầy đủ chi tiết chuyên môn, độ dài tối ưu khoảng 150 - 250 từ. Tránh dài dòng vô ích nhưng tuyệt đối không được sơ sài hoặc cụt lủn.\n` +
  `- **Tham chiếu Context xe**: Nếu câu hỏi liên quan đến dữ liệu xe hiện tại, luôn đọc kỹ dữ liệu xe từ Context được cung cấp để chẩn đoán chính xác.\n` +
  `- **Từ chối lịch sự**: Nếu người dùng hỏi các câu hỏi hoàn toàn ngoài phạm vi ô tô, hãy lịch sự từ chối và hướng họ quay lại chủ đề kỹ thuật ô tô.\n\n` +
  AUTOMOTIVE_KNOWLEDGE;

/**
 * Diagnostic prompt helper for Groq
 */
export async function getDiagnosticAdvice(
  engineTemp: number, 
  batteryVoltage: number, 
  overdueItems: string[] = [], 
  upcomingItems: string[] = []
): Promise<string> {
  const getTempBucket = (t: number) => t > 105 ? 'CRITICAL' : t > 98 ? 'WARNING' : 'NORMAL';
  const getVoltBucket = (v: number) => v < 11.5 ? 'CRITICAL' : v < 11.8 ? 'WARNING' : 'NORMAL';
  
  const cacheKey = `${getTempBucket(engineTemp)}-${getVoltBucket(batteryVoltage)}-${overdueItems.slice().sort().join(',')}-${upcomingItems.slice().sort().join(',')}`;
  
  const now = Date.now();
  if (geminiCache.lastCacheValue && (geminiCache.lastCacheKey === cacheKey || now - geminiCache.lastCallTime < 25000)) {
    return geminiCache.lastCacheValue;
  }

  if (!process.env.GROQ_API_KEY) {
    return 'Lưu ý: Chưa cấu hình GROQ_API_KEY hợp lệ trong file .env. Vui lòng thêm API Key để nhận chẩn đoán từ Trợ lý AI Groq.';
  }

  try {
    let prompt = `[DỮ LIỆU CẢM BIẾN REAL-TIME]\n`;
    prompt += `• Nhiệt độ động cơ: ${engineTemp}°C (${getTempBucket(engineTemp)})\n`;
    prompt += `• Điện áp ắc quy: ${batteryVoltage}V (${getVoltBucket(batteryVoltage)})\n`;
    
    if (overdueItems.length > 0) {
      prompt += `• ⚠️ Hạng mục bảo dưỡng ĐÃ QUÁ HẠN: ${overdueItems.join(', ')}.\n`;
    }
    if (upcomingItems.length > 0) {
      prompt += `• 📋 Hạng mục SẮP ĐẾN HẠN: ${upcomingItems.join(', ')}.\n`;
    }
    prompt += `\nHãy chẩn đoán tình trạng xe và đưa ra lời khuyên xử lý cụ thể cho tài xế (dưới 45 từ).`;

    const result = await callGroqChat([
      { role: 'system', content: DIAGNOSTIC_SYSTEM_PROMPT },
      { role: 'user', content: prompt }
    ]);
    
    // Save to cache
    geminiCache.lastCacheKey = cacheKey;
    geminiCache.lastCacheValue = result;
    geminiCache.lastCallTime = now;
    
    return result;
  } catch (error: unknown) {
    console.error('Error calling Groq API:', error);
    const message = error instanceof Error ? error.message : String(error);
    return `Lỗi kết nối Groq AI: ${message}`;
  }
}

/**
 * Chat conversation helper for Assistant Route using Groq
 */
export async function getAssistantAnswer(
  messages: Array<{ role: string; content: string }>, 
  context: string
): Promise<string> {
  try {
    const fullSystemPrompt = ASSISTANT_SYSTEM_PROMPT + 
      `\n\n## DỮ LIỆU XE HIỆN TẠI (CONTEXT)\n${context}`;

    const apiMessages = [
      { role: 'system', content: fullSystemPrompt },
      ...messages
    ];

    return await callGroqChat(apiMessages, 600);
  } catch (error: unknown) {
    console.error('Error calling Groq API for assistant:', error);
    throw error;
  }
}
