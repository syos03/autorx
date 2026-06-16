# Bản hoàn thiện đề tài: Smart Vehicle Management System on AWS IoT

## 1. Chốt đề tài

**Tên đề tài tiếng Anh:**  
**Smart Vehicle Management System on AWS IoT**

**Tên đề tài tiếng Việt:**  
**Hệ thống quản lý xe thông minh trên AWS IoT**

Đây là dự án kết hợp giữa hai hướng:

- **Giám sát xe:** thu thập dữ liệu vận hành như tốc độ, nhiệt độ động cơ, số km đã chạy.
- **Nhắc lịch bảo dưỡng:** tự động cảnh báo khi xe đạt mốc cần bảo dưỡng.

Kiến trúc chính sử dụng **AWS IoT Core** để nhận dữ liệu từ xe hoặc thiết bị mô phỏng xe. Đây là hướng sát thực tế hơn vì xe thật thường gửi dữ liệu qua mô hình IoT/MQTT thay vì gọi API HTTP thông thường.

## 2. Lý do chọn đề tài

Nhu cầu sử dụng ô tô, xe cá nhân, xe giao hàng và xe dịch vụ ngày càng phổ biến. Khi số lượng xe tăng, việc theo dõi tình trạng xe thủ công dễ gặp nhiều vấn đề:

- Chủ xe dễ quên lịch bảo dưỡng định kỳ.
- Doanh nghiệp nhỏ khó theo dõi tình trạng từng xe.
- Xe chạy quá tốc độ có thể gây mất an toàn.
- Động cơ quá nóng có thể dẫn đến hư hỏng.
- Dữ liệu vận hành không được lưu lại để kiểm tra.
- Không có cảnh báo tự động khi xe có dấu hiệu bất thường.

Vì vậy, đề tài này có tính thực tế cao, phù hợp với xu hướng IoT, cloud và quản lý phương tiện thông minh.

## 3. Bài toán cần giải quyết

Bài toán của dự án:

> Làm thế nào để xây dựng một hệ thống cloud có thể nhận dữ liệu xe theo thời gian gần thực, xử lý dữ liệu, lưu trữ, ghi log, đo lường và gửi cảnh báo khi xe có dấu hiệu bất thường hoặc đến hạn bảo dưỡng?

Trong phiên bản workshop, hệ thống sử dụng **Vehicle Simulator** để mô phỏng dữ liệu xe. Trong thực tế, simulator có thể được thay bằng thiết bị gắn trên xe thật như OBD-II reader, CAN bus gateway, Raspberry Pi, ESP32 hoặc thiết bị telematics.

## 4. Mục tiêu dự án

Sau khi hoàn thành, hệ thống cần đạt được các mục tiêu sau:

- Xe mô phỏng gửi dữ liệu lên AWS IoT Core.
- IoT Rule chuyển dữ liệu đến AWS Lambda.
- Lambda xử lý dữ liệu telemetry.
- Dữ liệu vận hành được lưu vào DynamoDB.
- Dữ liệu bảo dưỡng được lưu hoặc cập nhật trong DynamoDB.
- CloudWatch ghi log và hỗ trợ theo dõi hệ thống.
- CloudWatch Metric/Alarm hỗ trợ phát hiện tình trạng cảnh báo.
- SNS gửi email khi xe quá tốc độ, quá nhiệt hoặc đến hạn bảo dưỡng.
- API Gateway cung cấp API quản lý hoặc tra cứu dữ liệu bảo dưỡng.
- Workshop có tài liệu song ngữ Việt / Anh.
- Có test case, screenshot, cleanup guide và reflection cá nhân.

## 5. Kiến trúc hệ thống

Đây là kiến trúc chính được chọn cho project:

```mermaid
flowchart LR
    A["Vehicle Simulator / Real Vehicle"] --> B["AWS IoT Core"]
    B --> C["IoT Rule"]
    C --> D["AWS Lambda"]
    D --> E["DynamoDB<br/>Telemetry Data"]
    D --> F["DynamoDB<br/>Maintenance Data"]
    D --> G["CloudWatch Logs"]
    D --> H["CloudWatch Metrics"]
    H --> I["CloudWatch Alarm"]
    I --> J["SNS<br/>Maintenance / Warning Email"]
    D --> J

    K["Web/API Client"] --> L["API Gateway"]
    L --> M["Lambda API"]
    M --> F
    M --> E
```

## 6. Vì sao chọn kiến trúc này

Kiến trúc này được chọn vì phù hợp hơn với bài toán xe thông minh:

- Xe thật thường gửi dữ liệu dạng IoT/MQTT, nên AWS IoT Core hợp lý hơn API Gateway cho luồng telemetry.
- IoT Rule giúp route dữ liệu từ topic MQTT sang Lambda một cách tự động.
- Lambda phù hợp để xử lý dữ liệu event-driven.
- DynamoDB phù hợp để lưu dữ liệu telemetry và trạng thái bảo dưỡng.
- CloudWatch giúp ghi log, theo dõi lỗi và tạo metric.
- CloudWatch Alarm và SNS giúp gửi cảnh báo tự động.
- API Gateway vẫn được dùng cho luồng quản lý, ví dụ xem thông tin xe hoặc cập nhật lịch bảo dưỡng.

Nói ngắn gọn:

- **AWS IoT Core** dùng cho dữ liệu từ xe.
- **API Gateway** dùng cho thao tác quản lý từ người dùng hoặc frontend.

## 7. Luồng xử lý chính

### 7.1. Luồng telemetry từ xe

```text
Vehicle Simulator / Real Vehicle
-> AWS IoT Core
-> IoT Rule
-> AWS Lambda
-> DynamoDB Telemetry Data
-> CloudWatch Logs / Metrics
-> SNS Email Alert
```

Các bước:

1. Xe mô phỏng tạo dữ liệu vận hành.
2. Xe publish dữ liệu vào MQTT topic trên AWS IoT Core.
3. IoT Rule bắt message từ topic.
4. IoT Rule kích hoạt Lambda xử lý dữ liệu.
5. Lambda validate dữ liệu.
6. Lambda kiểm tra cảnh báo.
7. Lambda lưu dữ liệu telemetry vào DynamoDB.
8. Lambda ghi log vào CloudWatch.
9. Nếu có bất thường, hệ thống gửi email qua SNS.

### 7.2. Luồng quản lý bảo dưỡng

```text
Web/API Client
-> API Gateway
-> Lambda API
-> DynamoDB Maintenance Data
```

Các bước:

1. Người dùng hoặc frontend gọi API.
2. API Gateway chuyển request đến Lambda API.
3. Lambda API đọc hoặc cập nhật dữ liệu bảo dưỡng trong DynamoDB.
4. API trả kết quả về client.

## 8. Dịch vụ AWS sử dụng

| Dịch vụ | Vai trò | Lý do chọn |
|---|---|---|
| AWS IoT Core | Nhận dữ liệu telemetry từ xe | Phù hợp mô hình IoT/MQTT, sát thực tế xe thật |
| IoT Rule | Chuyển dữ liệu IoT sang Lambda | Tự động route message theo topic |
| AWS Lambda | Xử lý telemetry và API logic | Serverless, event-driven, không cần quản lý server |
| Amazon DynamoDB | Lưu telemetry và maintenance data | Managed NoSQL, phù hợp dữ liệu xe dạng document |
| Amazon CloudWatch Logs | Ghi log xử lý | Debug, kiểm thử, chứng minh hệ thống hoạt động |
| Amazon CloudWatch Metrics | Theo dõi số lượng cảnh báo hoặc lỗi | Phục vụ monitoring và đo lường |
| Amazon CloudWatch Alarm | Kích hoạt cảnh báo theo metric | Tự động phát hiện ngưỡng bất thường |
| Amazon SNS Email | Gửi email cảnh báo | Đơn giản, phù hợp workshop |
| Amazon API Gateway | Cung cấp API quản lý bảo dưỡng | Tách luồng quản lý khỏi luồng telemetry |
