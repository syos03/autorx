import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { GetCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getDiagnosticAdvice } from '@/lib/gemini';

const DEFAULT_VEHICLE_ID = 'default-vehicle-001';

export async function GET() {
  try {
    const vehicleRes = await dynamo.send(new GetCommand({
      TableName: TABLES.VEHICLE,
      Key: { id: DEFAULT_VEHICLE_ID },
    }));
    const vehicle = vehicleRes.Item;

    if (!vehicle) {
      return NextResponse.json({
        vehicle: null,
        maintenances: [],
        latestTelemetry: null,
        aiAdvice: 'Hệ thống chưa có dữ liệu xe.',
      });
    }

    // Fetch all maintenance tasks
    const mainRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.MAINTENANCE,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
    }));
    const maintenances = mainRes.Items || [];

    // Fetch latest telemetry (1 record, descending)
    const telRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.TELEMETRY,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
      ScanIndexForward: false,
      Limit: 1,
    }));
    const latestTelemetry = telRes.Items?.[0] || null;

    const overdueNames = maintenances.filter(m => m.status === 'OVERDUE').map(m => m.itemType);
    const upcomingNames = maintenances.filter(m => m.status === 'UPCOMING').map(m => m.itemType);

    let aiAdvice = '';
    if (latestTelemetry && (vehicle.status !== 'NORMAL' || overdueNames.length > 0 || upcomingNames.length > 0)) {
      aiAdvice = await getDiagnosticAdvice(
        latestTelemetry.engineTemp,
        latestTelemetry.batteryVoltage,
        overdueNames,
        upcomingNames
      );
    } else {
      aiAdvice = 'Hệ thống hoạt động tốt. Tất cả các thông số động cơ và nguồn điện ắc quy đều nằm trong ngưỡng an toàn.';
    }

    return NextResponse.json({ vehicle, maintenances, latestTelemetry, aiAdvice });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { maintenanceId } = body; // maintenanceId = itemType (SK trong DynamoDB)

    if (!maintenanceId) {
      return NextResponse.json({ error: 'Thiếu ID hạng mục bảo dưỡng' }, { status: 400 });
    }

    const vehicleRes = await dynamo.send(new GetCommand({
      TableName: TABLES.VEHICLE,
      Key: { id: DEFAULT_VEHICLE_ID },
    }));
    const vehicle = vehicleRes.Item;
    if (!vehicle) return NextResponse.json({ error: 'Không tìm thấy xe' }, { status: 404 });

    // Reset maintenance: set lastServiceKm = current ODO, status = PENDING
    await dynamo.send(new UpdateCommand({
      TableName: TABLES.MAINTENANCE,
      Key: { vehicleId: vehicle.id, itemType: maintenanceId },
      UpdateExpression: 'SET lastServiceKm = :km, #s = :s',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: { ':km': vehicle.currentTotalKm, ':s': 'PENDING' },
    }));

    // Re-evaluate vehicle status
    const allMainRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.MAINTENANCE,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
    }));
    const allMaintenances = allMainRes.Items || [];
    const hasOverdue = allMaintenances.some(m => m.status === 'OVERDUE');
    const hasUpcoming = allMaintenances.some(m => m.status === 'UPCOMING');

    const telRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.TELEMETRY,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
      ScanIndexForward: false,
      Limit: 1,
    }));
    const latestTelemetry = telRes.Items?.[0];

    let newVehicleStatus = 'NORMAL';
    if (latestTelemetry) {
      if (latestTelemetry.engineTemp > 105 || latestTelemetry.batteryVoltage < 11.5) {
        newVehicleStatus = 'CRITICAL';
      } else if (latestTelemetry.engineTemp > 98 || latestTelemetry.batteryVoltage < 11.8 || hasOverdue || hasUpcoming) {
        newVehicleStatus = 'WARNING';
      }
    } else if (hasOverdue || hasUpcoming) {
      newVehicleStatus = 'WARNING';
    }

    if (vehicle.status !== newVehicleStatus) {
      await dynamo.send(new UpdateCommand({
        TableName: TABLES.VEHICLE,
        Key: { id: vehicle.id },
        UpdateExpression: 'SET #s = :s',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':s': newVehicleStatus },
      }));
    }

    return NextResponse.json({ success: true, maintenance: { vehicleId: vehicle.id, itemType: maintenanceId, status: 'PENDING' } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
