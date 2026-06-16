# Tổng hợp nội dung: Smart Vehicle Management System on AWS IoT

### 1. Thông tin chung về đề tài
* **Tên tiếng Anh:** Smart Vehicle Management System on AWS IoT
* **Tên tiếng Việt:** Hệ thống quản lý xe thông minh trên AWS IoT
* **Tính chất:** Dự án kết hợp 2 hướng:
  * **Giám sát xe:** Thu thập dữ liệu vận hành (tốc độ, nhiệt độ động cơ, số km).
  * **Nhắc lịch bảo dưỡng:** Tự động cảnh báo khi đến mốc bảo dưỡng.
* **Định hướng kỹ thuật:** Dùng **AWS IoT Core** (giao thức MQTT) để nhận dữ liệu từ xe thay vì dùng API HTTP thông thường, giúp sát với thực tế vận hành của thiết bị IoT.

### 2. Lý do chọn đề tài
Việc quản lý xe (cá nhân, giao hàng, dịch vụ) theo cách thủ công hiện nay gặp nhiều hạn chế:
* Chủ xe dễ quên lịch bảo dưỡng.
* Doanh nghiệp khó theo dõi tình trạng chi tiết của từng xe.
* Các rủi ro an toàn: Xe chạy quá tốc độ, động cơ quá nóng dễ gây hư hỏng.
* Dữ liệu vận hành không được lưu trữ lại để đối chiếu.
* Thiếu cơ chế cảnh báo tự động khi có bất thường.

$\rightarrow$ **Kết luận:** Đề tài mang tính thực tiễn cao, bắt kịp xu hướng IoT, Cloud và quản lý phương tiện thông minh.

### 3. Bài toán cần giải quyết
* **Yêu cầu:** Xây dựng hệ thống Cloud nhận dữ liệu xe gần thời gian thực (near real-time) $\rightarrow$ Xử lý $\rightarrow$ Lưu trữ $\rightarrow$ Ghi log $\rightarrow$ Đo lường $\rightarrow$ Gửi cảnh báo tự động.
* **Thiết bị đầu vào:** 
  * Trong workshop: Dùng **Vehicle Simulator** để giả lập dữ liệu.
  * Trong thực tế: Có thể thay thế bằng phần cứng thật như **OBD-II reader, CAN bus gateway, Raspberry Pi, ESP32, thiết bị telematics**.

### 4. Mục tiêu chi tiết của dự án (Deliverables)
Hệ thống và dự án hoàn thiện phải đáp ứng các tiêu chí:
1. Xe mô phỏng gửi dữ liệu thành công lên **AWS IoT Core**.
2. **IoT Rule** tự động chuyển dữ liệu sang **AWS Lambda**.
3. **Lambda** xử lý dữ liệu telemetry.
4. Lưu trữ dữ liệu vận hành và bảo dưỡng vào **DynamoDB**.
5. **CloudWatch** ghi log và hỗ trợ giám sát hệ thống.
6. **CloudWatch Metric/Alarm** phát hiện các tình trạng cần cảnh báo.
7. **SNS** gửi email khi: xe quá tốc độ, quá nhiệt động cơ, hoặc đến hạn bảo dưỡng.
8. **API Gateway** cung cấp API để tra cứu/quản lý dữ liệu bảo dưỡng.
9. **Tài liệu bàn giao:** Có tài liệu workshop **song ngữ (Việt / Anh)**.
10. **Kiểm thử & Vận hành:** Cung cấp đầy đủ **test case, screenshot**, hướng dẫn dọn dẹp tài nguyên (**cleanup guide**) và **reflection cá nhân**.

### 5 & 6. Kiến trúc hệ thống và Lý do lựa chọn
Kiến trúc chia làm 2 luồng rõ rệt để tối ưu hệ thống:
* **Luồng Telemetry (Dành cho xe):** Dùng `AWS IoT Core` vì xe thật dùng giao thức MQTT. Sau đó dùng `IoT Rule` để trigger `Lambda` (xử lý logic event-driven). Cuối cùng lưu vào `DynamoDB` (NoSQL hợp lưu dạng document) và dùng `CloudWatch + SNS` để cảnh báo.
* **Luồng Quản lý (Dành cho người dùng/Frontend):** Dùng `API Gateway` kết nối tới `Lambda API` để tách biệt thao tác xem/cập nhật thông tin với luồng dữ liệu liên tục từ xe.

### 7. Luồng xử lý chính (Workflows)
**7.1. Luồng telemetry từ xe (9 bước):**
1. Xe mô phỏng tạo dữ liệu.
2. Publish vào MQTT topic trên IoT Core.
3. IoT Rule bắt message.
4. IoT Rule gọi Lambda.
5. Lambda validate dữ liệu.
6. Lambda kiểm tra cảnh báo.
7. Lambda lưu dữ liệu vào DynamoDB.
8. Lambda ghi log vào CloudWatch.
9. Gửi email qua SNS nếu có bất thường.

**7.2. Luồng quản lý bảo dưỡng (4 bước):**
1. Client gọi API.
2. API Gateway nhận request và chuyển cho Lambda API.
3. Lambda API đọc/cập nhật DB (DynamoDB).
4. Trả kết quả về cho Client.

### 8. Chi tiết 9 dịch vụ AWS được sử dụng

| Dịch vụ | Vai trò trong hệ thống | Lý do sử dụng |
|---|---|---|
| **AWS IoT Core** | Nhận dữ liệu telemetry | Hỗ trợ MQTT, phù hợp với thiết bị IoT thực tế. |
| **IoT Rule** | Điều hướng dữ liệu | Tự động bắt message theo topic để gửi đi xử lý. |
| **AWS Lambda** | Xử lý logic & API | Serverless, chạy theo event, không cần quản lý server. |
| **Amazon DynamoDB** | Lưu trữ dữ liệu | Managed NoSQL, tối ưu cho dữ liệu xe dạng document. |
| **CloudWatch Logs** | Ghi log xử lý | Dùng để debug và chứng minh luồng hoạt động. |
| **CloudWatch Metrics** | Theo dõi lỗi & cảnh báo | Phục vụ đo lường hệ thống (Monitoring). |
| **CloudWatch Alarm** | Kích hoạt cảnh báo | Tự động phát hiện khi vượt ngưỡng an toàn. |
| **Amazon SNS** | Gửi email | Gửi thông báo đơn giản, hiệu quả cho workshop. |
| **API Gateway** | Điểm cuối (Endpoint) API | Giúp tách biệt luồng quản lý với luồng telemetry. |
