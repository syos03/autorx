import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { GetCommand, UpdateCommand, DeleteCommand, QueryCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { licensePlate, modelName, currentTotalKm, status } = body;

    const res = await dynamo.send(new GetCommand({ TableName: TABLES.VEHICLE, Key: { id } }));
    if (!res.Item) return NextResponse.json({ error: 'Không tìm thấy xe' }, { status: 404 });

    const vehicle = res.Item;

    // Check duplicate license plate
    if (licensePlate && licensePlate !== vehicle.licensePlate) {
      const existing = await dynamo.send(new QueryCommand({
        TableName: TABLES.VEHICLE,
        IndexName: 'licensePlate-index',
        KeyConditionExpression: 'licensePlate = :lp',
        ExpressionAttributeValues: { ':lp': licensePlate },
      }));
      if ((existing.Items?.length || 0) > 0) {
        return NextResponse.json({ error: 'Biển số xe đã tồn tại trong hệ thống' }, { status: 409 });
      }
    }

    const updates: string[] = [];
    const names: Record<string, string> = {};
    const values: Record<string, unknown> = {};

    if (licensePlate) { updates.push('licensePlate = :lp'); values[':lp'] = licensePlate; }
    if (modelName) { updates.push('modelName = :mn'); values[':mn'] = modelName; }
    if (currentTotalKm !== undefined) { updates.push('currentTotalKm = :km'); values[':km'] = Number(currentTotalKm); }
    if (status) { updates.push('#s = :st'); names['#s'] = 'status'; values[':st'] = status; }

    await dynamo.send(new UpdateCommand({
      TableName: TABLES.VEHICLE,
      Key: { id },
      UpdateExpression: `SET ${updates.join(', ')}`,
      ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
      ExpressionAttributeValues: values,
    }));

    const updated = { ...vehicle, ...Object.fromEntries(Object.entries({ licensePlate, modelName, currentTotalKm, status }).filter(([, v]) => v !== undefined)) };
    return NextResponse.json({ success: true, vehicle: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const res = await dynamo.send(new GetCommand({ TableName: TABLES.VEHICLE, Key: { id } }));
    if (!res.Item) return NextResponse.json({ error: 'Không tìm thấy xe' }, { status: 404 });

    // Delete all telemetry records for this vehicle
    const telRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.TELEMETRY,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': id },
      ProjectionExpression: 'vehicleId, #ts',
      ExpressionAttributeNames: { '#ts': 'timestamp' },
    }));
    const telItems = telRes.Items || [];
    if (telItems.length > 0) {
      // BatchWrite in chunks of 25
      for (let i = 0; i < telItems.length; i += 25) {
        await dynamo.send(new BatchWriteCommand({
          RequestItems: {
            [TABLES.TELEMETRY]: telItems.slice(i, i + 25).map(item => ({
              DeleteRequest: { Key: { vehicleId: item.vehicleId, timestamp: item.timestamp } },
            })),
          },
        }));
      }
    }

    // Delete all maintenance records
    const mainRes = await dynamo.send(new QueryCommand({
      TableName: TABLES.MAINTENANCE,
      KeyConditionExpression: 'vehicleId = :vid',
      ExpressionAttributeValues: { ':vid': id },
    }));
    const mainItems = mainRes.Items || [];
    if (mainItems.length > 0) {
      for (let i = 0; i < mainItems.length; i += 25) {
        await dynamo.send(new BatchWriteCommand({
          RequestItems: {
            [TABLES.MAINTENANCE]: mainItems.slice(i, i + 25).map(item => ({
              DeleteRequest: { Key: { vehicleId: item.vehicleId, itemType: item.itemType } },
            })),
          },
        }));
      }
    }

    await dynamo.send(new DeleteCommand({ TableName: TABLES.VEHICLE, Key: { id } }));
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
