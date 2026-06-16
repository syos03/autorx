import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAssistantAnswer } from '@/lib/gemini';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { question, history } = body;

    if (!question) {
      return NextResponse.json({ error: 'Thiếu câu hỏi' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findFirst();
    if (!vehicle) {
      return NextResponse.json({ error: 'Chưa có thông tin xe trong hệ thống' }, { status: 404 });
    }

    const latestTelemetry = await prisma.telemetry.findFirst({
      where: { vehicleId: vehicle.id },
      orderBy: { timestamp: 'desc' },
    });

    const maintenances = await prisma.maintenance.findMany({
      where: { vehicleId: vehicle.id },
    });

    // Format contexts to provide rich parameters to Gemini
    const telemetryContext = latestTelemetry
      ? `Nhiệt độ máy hiện tại: ${latestTelemetry.engineTemp}°C, Điện áp bình: ${latestTelemetry.batteryVoltage}V, Tốc độ hiện tại: ${latestTelemetry.speed} km/h.`
      : 'Chưa nhận được dữ liệu cảm biến nào.';

    const maintenanceContext = maintenances
      .map(m => `- ${m.itemType}: Chu kỳ ${m.intervalKm} km, bảo dưỡng lần cuối ở mốc ODO ${m.lastServiceKm} km, trạng thái hiện tại: ${m.status}`)
      .join('\n');

    const context = 
      `Dòng xe: ${vehicle.modelName} (Biển số: ${vehicle.licensePlate})\n` +
      `ODO hiện tại: ${vehicle.currentTotalKm.toFixed(1)} km\n` +
      `Trạng thái hệ thống: ${vehicle.status}\n` +
      `Thông số cảm biến: ${telemetryContext}\n` +
      `Lịch sử bảo dưỡng:\n${maintenanceContext}`;

    // Format history messages for Groq API
    const historyArray = history || [];
    const formattedMessages = historyArray
      .filter((h: any) => h.role && h.text)
      .map((h: any) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.text
      }));

    // Fall back to a single question if history is empty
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
