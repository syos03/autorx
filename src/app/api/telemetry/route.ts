import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import {
  GetCommand, PutCommand, QueryCommand, ScanCommand, UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_VEHICLE_ID = 'default-vehicle-001';

async function getOrCreateDefaultVehicle() {
  // Try to get existing default vehicle
  const res = await dynamo.send(new GetCommand({
    TableName: TABLES.VEHICLE,
    Key: { id: DEFAULT_VEHICLE_ID },
  }));

  if (res.Item) return res.Item;

  // Create default vehicle
  const vehicle = {
    id: DEFAULT_VEHICLE_ID,
    licensePlate: '30A-123.45',
    modelName: 'Honda City',
    currentTotalKm: 0,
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
      Item: { vehicleId: DEFAULT_VEHICLE_ID, ...m, lastServiceKm: 0, status: 'PENDING' },
    }));
  }

  return vehicle;
}

export async function GET() {
  try {
    const vehicle = await getOrCreateDefaultVehicle();

    // Query 20 most recent telemetry records (ScanIndexForward: false = descending)
    const res = await dynamo.send(new QueryCommand({
      TableName: TABLES.TELEMETRY,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicle.id },
      ScanIndexForward: false,
      Limit: 20,
    }));

    const telemetries = (res.Items || []).reverse(); // ascending for chart
    return NextResponse.json({ vehicle, telemetries });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { speed, engineTemp, batteryVoltage, incrementKm } = body;

    const vehicle = await getOrCreateDefaultVehicle();
    const vehicleId = vehicle.id;
    const newTotalKm = (vehicle.currentTotalKm || 0) + (incrementKm || 0);

    // Save telemetry record
    await dynamo.send(new PutCommand({
      TableName: TABLES.TELEMETRY,
      Item: {
        vehicleId,
        timestamp: new Date().toISOString(),
        id: uuidv4(),
        speed: Number(speed),
        engineTemp: Number(engineTemp),
        batteryVoltage: Number(batteryVoltage),
        isAbnormal: engineTemp > 105 || batteryVoltage < 11.5,
      },
    }));

    // Evaluate maintenance status
    const mainRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.MAINTENANCE,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': vehicleId },
    }));
    const schedules = mainRes.Items || [];

    let hasOverdue = false;
    let hasUpcoming = false;

    for (const schedule of schedules) {
      const kmDrivenSinceLast = newTotalKm - schedule.lastServiceKm;
      const kmRemaining = schedule.intervalKm - kmDrivenSinceLast;

      let newSchedStatus = 'PENDING';
      if (kmRemaining <= 0) { newSchedStatus = 'OVERDUE'; hasOverdue = true; }
      else if (kmRemaining <= 500) { newSchedStatus = 'UPCOMING'; hasUpcoming = true; }

      if (schedule.status !== newSchedStatus) {
        await dynamo.send(new UpdateCommand({
          TableName: TABLES.MAINTENANCE,
          Key: { vehicleId, itemType: schedule.itemType },
          UpdateExpression: 'SET #s = :s',
          ExpressionAttributeNames: { '#s': 'status' },
          ExpressionAttributeValues: { ':s': newSchedStatus },
        }));
      }
    }

    // Compute vehicle status
    let vehicleStatus = 'NORMAL';
    if (engineTemp > 105 || batteryVoltage < 11.5) {
      vehicleStatus = 'CRITICAL';
    } else if (engineTemp > 98 || batteryVoltage < 11.8 || hasOverdue || hasUpcoming) {
      vehicleStatus = 'WARNING';
    }

    await dynamo.send(new UpdateCommand({
      TableName: TABLES.VEHICLE,
      Key: { id: vehicleId },
      UpdateExpression: 'SET currentTotalKm = :km, #s = :status',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: { ':km': newTotalKm, ':status': vehicleStatus },
    }));

    const updatedVehicle = { ...vehicle, currentTotalKm: newTotalKm, status: vehicleStatus };
    return NextResponse.json({ success: true, vehicle: updatedVehicle });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
