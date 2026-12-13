# Luồng OAuth

## Đăng ký client (3 cơ chế)

- Client ID Metadata Document (CIMD) -> Hướng chuẩn
- Pre-registered -> Vẫn dùng được
- Dynamic client registration

## Kiểm tra iss

| `authorization_response_iss_parameter_supported` | `iss` trong response | Client làm gì                            |
| ------------------------------------------------ | -------------------- | ---------------------------------------- |
| `true`                                           | có                   | So sánh chuỗi đơn giản với issuer đã ghi |
| `true`                                           | không                | **Từ chối response**                     |
| `false` hoặc vắng                                | có                   | So sánh chuỗi đơn giản với issuer đã ghi |
| `false` hoặc vắng                                | không                | Đi tiếp                                  |
