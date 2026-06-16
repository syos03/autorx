Dưới đây là bản thiết kế chi tiết toàn bộ dự án Hệ thống Giám sát & Nhắc lịch Bảo dưỡng Xe, được tối ưu hóa hoàn toàn để chạy 100% trên Local (Localhost). Phương án này giúp bạn kiểm soát toàn bộ mã nguồn, dễ debug và cực kỳ thuận tiện khi mang máy tính lên trường để demo trực tiếp.1. Tổng quan Kiến trúc Local (Full-stack Next.js)Dự án sẽ gom gọn cả Giao diện (Frontend) và Xử lý logic/Database (Backend) vào trong một dự án Next.js 15 duy nhất, chạy tại địa chỉ localhost:3000.Ngôn ngữ: TypeScript (đảm bảo chặt chẽ về kiểu dữ liệu cảm biến).Giao diện: Tailwind v4 + Lucide Icons (làm các biểu đồ, đèn báo xe).Cơ sở dữ liệu: PostgreSQL cài local (kết nối qua Prisma ORM).Trợ lý AI: Google Gemini API (gọi trực tiếp từ Backend thông qua API Key lưu ở file .env.local).2. Cấu trúc thư mục Dự án (Folder Structure)Kiến trúc thư mục chuẩn của Next.js 15 (App Router) để bạn tổ chức code sạch sẽ:Plaintextmy-vehicle-project/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Giao diện chung (Navbar, Sidebar)
│   │   ├── page.tsx            # Trang chủ giới thiệu hệ thống
│   │   ├── simulator/          
│   │   │   └── page.tsx        # TRANG 1: Bộ giả lập thông số xe
│   │   ├── dashboard/          
│   │   │   └── page.tsx        # TRANG 2: Màn hình theo dõi của chủ xe
│   │   └── api/
│   │       ├── telemetry/
│   │       │   └── route.ts    # API nhận dữ liệu từ Simulator gửi lên
│   │       └── maintenance/
│   │           └── route.ts    # API lấy lịch sửa chữa và gọi Gemini AI
│   ├── components/             # Các UI Component dùng chung (Chart, Gauge)
│   └── lib/
│       ├── prisma.ts           # Khởi tạo kết nối PostgreSQL
│       └── gemini.ts           # Cấu hình gọi API Gemini
├── prisma/
│   └── schema.prisma           # Thiết kế các bảng Database
├── .env.local                  # Lưu DATABASE_URL và GEMINI_API_KEY
└── package.json
3. Thiết kế Cơ sở dữ liệu (Prisma Schema)Bạn mở file prisma/schema.prisma và định nghĩa 3 bảng dữ liệu cốt lõi sau để lưu xuống PostgreSQL local:Đoạn mãdatasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// 1. Quản lý thông tin xe
model Vehicle {
  id              String   @id @default(uuid())
  licensePlate    String   @unique // Biển số xe
  modelName       String           // Tên dòng xe (Ví dụ: Honda City)
  currentTotalKm  Float    @default(0) // Số ODO hiện tại
  status          String   @default("NORMAL") // NORMAL, WARNING, CRITICAL

  telemetries     Telemetry[]
  maintenances    Maintenance[]
}

// 2. Lưu lịch sử dữ liệu cảm biến từ bộ giả lập gửi về
model Telemetry {
  id             String   @id @default(uuid())
  vehicleId      String
  timestamp      DateTime @default(now())
  speed          Float    // Vận tốc (km/h)
  engineTemp     Float    // Nhiệt độ động cơ (°C)
  batteryVoltage Float    // Điện áp bình (V)
  isAbnormal     Boolean  @default(false)

  vehicle        Vehicle  @relation(fields: [vehicleId], references: [id])
}

// 3. Quản lý các hạng mục bảo dưỡng
model Maintenance {
  id              String   @id @default(uuid())
  vehicleId       String
  itemType        String   // Thay nhớt, Thay lọc gió, Kiểm tra phanh...
  lastServiceKm   Float    // Số km ở lần bảo dưỡng cuối
  intervalKm      Float    // Chu kỳ bảo dưỡng (Ví dụ: 5000 km)
  status          String   @default("PENDING") // PENDING, UPCOMING, OVERDUE

  vehicle         Vehicle  @relation(fields: [vehicleId], references: [id])
}
4. Kịch bản Code Logic Xử lý tại Backend (api/telemetry/route.ts)Mỗi khi trang Simulator bấm nút gửi dữ liệu, API này sẽ hứng, phân tích và đưa ra quyết định:TypeScriptimport { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const body = await request.json();
  const { vehicleId, speed, engineTemp, batteryVoltage, incrementKm } = body;

  // 1. Lấy thông tin xe hiện tại trong DB
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) return NextResponse.json({ error: "Không tìm thấy xe" }, { status: 404 });

  // 2. Tính toán số Km mới tích lũy được từ giả lập
  const newTotalKm = vehicle.currentTotalKm + (incrementKm || 0);

  // 3. Thuật toán kiểm tra dấu hiệu bất thường (Diagnostic Logic)
  let vehicleStatus = "NORMAL";
  let isAbnormal = false;

  if (engineTemp > 105 || batteryVoltage < 11.5) {
    vehicleStatus = "CRITICAL";
    isAbnormal = true;
  } else if (engineTemp > 98 || batteryVoltage < 11.8) {
    vehicleStatus = "WARNING";
  }

  // 4. Lưu log cảm biến vào bảng Telemetry
  await prisma.telemetry.create({
    data: { vehicleId, speed, engineTemp, batteryVoltage, isAbnormal }
  });

  // 5. Cập nhật lại số Km và trạng thái mới của xe
  const updatedVehicle = await prisma.vehicle.update({
    where: { id: vehicleId },
    data: { currentTotalKm: newTotalKm, status: vehicleStatus }
  });

  // 6. Thuật toán quét lịch bảo dưỡng (Maintenance Logic)
  const schedules = await prisma.maintenance.findMany({ where: { vehicleId } });
  for (const schedule of schedules) {
    const kmDrivenSinceLast = newTotalKm - schedule.lastServiceKm;
    const kmRemaining = schedule.intervalKm - kmDrivenSinceLast;

    let newSchedStatus = "PENDING";
    if (kmRemaining <= 0) {
      newSchedStatus = "OVERDUE"; // Quá hạn
    } else if (kmRemaining <= 500) {
      newSchedStatus = "UPCOMING"; // Sắp đến hạn
    }

    await prisma.maintenance.update({
      where: { id: schedule.id },
      data: { status: newSchedStatus }
    });
  }

  return NextResponse.json({ success: true, vehicle: updatedVehicle });
}
5. Kịch bản Demo thực tế khi bảo vệ Đồ ánĐể buổi báo cáo diễn ra mượt mà và thuyết phục, bạn sẽ chia màn hình máy tính làm 2 cửa sổ trình duyệt (Tab Simulator và Tab Dashboard):Thao tác trên Tab Simulator (/simulator)Hệ thống xử lý (Local Backend)Hiển thị trên Tab Dashboard (/dashboard)Kịch bản 1: Chọn xe Honda City, giữ nguyên các thông số mặc định (Nhiệt độ: 90°C, Điện áp: 14V) và bấm "Chạy xe".Nhận dữ liệu thấy mọi thứ nằm trong ngưỡng an toàn. Lưu vào DB với cờ isAbnormal = false.Màn hình hiển thị trạng thái xe màu xanh: "Xe hoạt động tốt". Đồ thị nhiệt độ chạy đường ngang ổn định.Kịch bản 2: Click vào nút "Giả lập thủng két nước" (Nhiệt độ vọt lên 108°C).Phát hiện engineTemp > 105. Lập tức đổi trạng thái xe sang CRITICAL. Gửi log lỗi sang Gemini API để xin lời khuyên.Giao diện Dashboard chớp đỏ liên tục. Hiện thông báo Pop-up: "Cảnh báo khẩn cấp: Động cơ quá nhiệt!". Trợ lý AI hiển thị văn bản hướng dẫn tài xế xử lý sự cố tại chỗ.Kịch bản 3: Bấm nút "Tăng tốc hành trình +4600 km" (Để đẩy số ODO từ 0 km lên 4600 km).Tính toán thấy chu kỳ thay nhớt (5000 km) chỉ còn cách 400 km (kmRemaining <= 500). Đổi trạng thái lịch sang UPCOMING.Thanh Progress Bar của hạng mục Thay dầu máy tự động đầy lên mốc 92% và chuyển từ màu xanh sang màu cam cảnh báo.6. Tính năng Trợ lý AI tích hợp LocalKhi trang Dashboard load dữ liệu lỗi, bạn viết một Route API gọi sang Gemini với cấu trúc Prompt ngắn gọn:Prompt gửi Gemini: "Xe có thông số: Nhiệt độ máy {engineTemp}°C, Điện áp bình {batteryVoltage}V. Hãy đưa ra 1 câu chẩn đoán ngắn gọn dưới 50 từ về tình trạng xe và lời khuyên xử lý cho tài xế."Kết quả trả về từ Gemini sẽ được render ngay dưới phần thông báo lỗi, giúp đồ án tăng tính công nghệ và thực tế rõ rệt.