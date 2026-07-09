import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { QueryCommand, ScanCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vehicleId = searchParams.get('vehicleId');
    const take = Math.min(Number(searchParams.get('take')) || 50, 200);
    const skip = Number(searchParams.get('skip')) || 0;

    let items: Record<string, unknown>[] = [];
    let total = 0;

    if (vehicleId) {
      // Efficient query by vehicleId
      const res = await dynamo.send(new QueryCommand({
        TableName: TABLES.TELEMETRY,
        KeyConditionExpression: 'vehicleId = :vid',
        ExpressionAttributeValues: { ':vid': vehicleId },
        ScanIndexForward: false,
      }));
      items = (res.Items || []) as Record<string, unknown>[];
      total = items.length;
    } else {
      // Scan all (admin overview)
      const res = await dynamo.send(new ScanCommand({ TableName: TABLES.TELEMETRY }));
      items = (res.Items || []).sort((a, b) =>
        String(b.timestamp).localeCompare(String(a.timestamp))
      ) as Record<string, unknown>[];
      total = items.length;
    }

    const paginated = items.slice(skip, skip + take);

    // Attach vehicle info (licensePlate, modelName) for each record
    const vehicleCache: Record<string, { licensePlate: string; modelName: string }> = {};
    const telemetries = await Promise.all(paginated.map(async (t) => {
      const vid = t.vehicleId as string;
      if (!vehicleCache[vid]) {
        const { GetCommand } = await import('@aws-sdk/lib-dynamodb');
        const vRes = await dynamo.send(new GetCommand({ TableName: TABLES.VEHICLE, Key: { id: vid } }));
        if (vRes.Item) vehicleCache[vid] = { licensePlate: vRes.Item.licensePlate, modelName: vRes.Item.modelName };
      }
      return { ...t, vehicle: vehicleCache[vid] || null };
    }));

    return NextResponse.json({ telemetries, total, take, skip });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vehicleId = searchParams.get('vehicleId');

    let items: { vehicleId: string; timestamp: string }[] = [];

    if (vehicleId) {
      const res = await dynamo.send(new QueryCommand({
        TableName: TABLES.TELEMETRY,
        KeyConditionExpression: 'vehicleId = :vid',
        ExpressionAttributeValues: { ':vid': vehicleId },
        ProjectionExpression: 'vehicleId, #ts',
        ExpressionAttributeNames: { '#ts': 'timestamp' },
      }));
      items = (res.Items || []) as { vehicleId: string; timestamp: string }[];
    } else {
      const res = await dynamo.send(new ScanCommand({
        TableName: TABLES.TELEMETRY,
        ProjectionExpression: 'vehicleId, #ts',
        ExpressionAttributeNames: { '#ts': 'timestamp' },
      }));
      items = (res.Items || []) as { vehicleId: string; timestamp: string }[];
    }

    // BatchDelete in chunks of 25
    for (let i = 0; i < items.length; i += 25) {
      await dynamo.send(new BatchWriteCommand({
        RequestItems: {
          [TABLES.TELEMETRY]: items.slice(i, i + 25).map(item => ({
            DeleteRequest: { Key: { vehicleId: item.vehicleId, timestamp: item.timestamp } },
          })),
        },
      }));
    }

    return NextResponse.json({ success: true, deletedCount: items.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
