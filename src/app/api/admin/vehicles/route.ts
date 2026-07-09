import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { ScanCommand, PutCommand, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  try {
    const res = await dynamo.send(new ScanCommand({ TableName: TABLES.VEHICLE }));
    const vehicles = res.Items || [];

    // Attach maintenance counts and data for each vehicle
    const enriched = await Promise.all(vehicles.map(async (v) => {
      const mainRes = await dynamo.send(new QueryCommand({
        TableName: TABLES.MAINTENANCE,
        KeyConditionExpression: 'vehicleId = :vid',
        ExpressionAttributeValues: { ':vid': v.id },
      }));
      const telRes = await dynamo.send(new QueryCommand({
        TableName: TABLES.TELEMETRY,
        KeyConditionExpression: 'vehicleId = :vid',
        ExpressionAttributeValues: { ':vid': v.id },
        Select: 'COUNT',
      }));
      const maintenances = mainRes.Items || [];
      return {
        ...v,
        maintenances,
        _count: { telemetries: telRes.Count || 0, maintenances: maintenances.length },
      } as typeof v & { maintenances: typeof maintenances; _count: { telemetries: number; maintenances: number } };
    }));

    // Sort by licensePlate
    enriched.sort((a, b) => (a.licensePlate || '').localeCompare(b.licensePlate || ''));
    return NextResponse.json({ vehicles: enriched });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licensePlate, modelName, currentTotalKm } = body;

    if (!licensePlate || !modelName) {
      return NextResponse.json({ error: 'Biển số và tên xe là bắt buộc' }, { status: 400 });
    }

    // Check duplicate license plate via GSI
    const existing = await dynamo.send(new QueryCommand({
      TableName: TABLES.VEHICLE,
      IndexName: 'licensePlate-index',
      KeyConditionExpression: 'licensePlate = :lp',
      ExpressionAttributeValues: { ':lp': licensePlate },
    }));
    if ((existing.Items?.length || 0) > 0) {
      return NextResponse.json({ error: 'Biển số xe đã tồn tại trong hệ thống' }, { status: 409 });
    }

    const vehicle = {
      id: uuidv4(),
      licensePlate,
      modelName,
      currentTotalKm: Number(currentTotalKm) || 0,
      status: 'NORMAL',
    };
    await dynamo.send(new PutCommand({ TableName: TABLES.VEHICLE, Item: vehicle }));

    // Create default maintenance schedules
    const maintenanceItems = [
      { itemType: 'Thay nhớt động cơ', intervalKm: 5000 },
      { itemType: 'Thay lọc gió điều hòa', intervalKm: 10000 },
      { itemType: 'Kiểm tra phanh xe', intervalKm: 8000 },
    ];
    for (const m of maintenanceItems) {
      await dynamo.send(new PutCommand({
        TableName: TABLES.MAINTENANCE,
        Item: { vehicleId: vehicle.id, ...m, lastServiceKm: 0, status: 'PENDING' },
      }));
    }

    return NextResponse.json({ success: true, vehicle });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
