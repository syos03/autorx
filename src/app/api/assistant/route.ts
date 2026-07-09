import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { getAssistantAnswer } from '@/lib/gemini';

const DEFAULT_VEHICLE_ID = 'default-vehicle-001';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { question, history } = body;

    if (!question) {
      return NextResponse.json({ error: 'Thiếu câu hỏi' }, { status: 400 });
    }

    const vehicleRes = await dynamo.send(new GetCommand({
      TableName: TABLES.VEHICLE,
      Key: { id: DEFAULT_VEHICLE_ID },
    }));
    const vehicle = vehicleRes.Item;
    if (!vehicle) {
      return NextResponse.json({ error: 'Chưa có thông tin xe trong hệ thống' }, { status: 404 });
    }

    const telRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.TELEMETRY,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
      ScanIndexForward: false,
      Limit: 1,
    }));
    const latestTelemetry = telRes.Items?.[0] || null;

    const mainRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.MAINTENANCE,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
    }));
    const maintenances = mainRes.Items || [];

    const telemetryContext = latestTelemetry
      ? `Nhiệt độ máy hiện tại: ${latestTelemetry.engineTemp}°C, Điện áp bình: ${latestTelemetry.batteryVoltage}V, Tốc độ hiện tại: ${latestTelemetry.speed} km/h.`
      : 'Chưa nhận được dữ liệu cảm biến nào.';

    const maintenanceContext = maintenances
      .map((m: Record<string, unknown>) => `- ${m.itemType}: Chu kỳ ${m.intervalKm} km, bảo dưỡng lần cuối ở mốc ODO ${m.lastServiceKm} km, trạng thái hiện tại: ${m.status}`)
      .join('\n');

    const context =
      `Dòng xe: ${vehicle.modelName} (Biển số: ${vehicle.licensePlate})\n` +
      `ODO hiện tại: ${Number(vehicle.currentTotalKm).toFixed(1)} km\n` +
      `Trạng thái hệ thống: ${vehicle.status}\n` +
      `Thông số cảm biến: ${telemetryContext}\n` +
      `Lịch sử bảo dưỡng:\n${maintenanceContext}`;

    const historyArray = history || [];
    const formattedMessages = historyArray
      .filter((h: { role?: string; text?: string }) => h.role && h.text)
      .map((h: { role: string; text: string }) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.text,
      }));

    const apiMessages = formattedMessages.length > 0
      ? formattedMessages
      : [{ role: 'user', content: question }];

    const answer = await getAssistantAnswer(apiMessages, context);
    return NextResponse.json({ answer });
  } catch (error: unknown) {
    console.error('Error in AI assistant API:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
