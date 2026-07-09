import { NextResponse } from 'next/server';
import { dynamo, TABLES } from '@/lib/dynamodb';
import { ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

export async function GET() {
  try {
    // Scan all vehicles
    const vehicleRes = await dynamo.send(new ScanCommand({ TableName: TABLES.VEHICLE }));
    const vehicles = vehicleRes.Items || [];

    const totalVehicles = vehicles.length;
    const warningVehicles = vehicles.filter(v => v.status === 'WARNING').length;
    const criticalVehicles = vehicles.filter(v => v.status === 'CRITICAL').length;

    // Count total telemetry (scan with SELECT COUNT)
    const telRes = await dynamo.send(new ScanCommand({
      TableName: TABLES.TELEMETRY,
      Select: 'COUNT',
    }));
    const totalTelemetry = telRes.Count || 0;

    // Count maintenance statuses (scan all maintenance records)
    const mainRes = await dynamo.send(new ScanCommand({ TableName: TABLES.MAINTENANCE }));
    const allMaintenances = mainRes.Items || [];
    const overdueMaintenances = allMaintenances.filter(m => m.status === 'OVERDUE').length;
    const upcomingMaintenances = allMaintenances.filter(m => m.status === 'UPCOMING').length;

    return NextResponse.json({
      totalVehicles,
      totalTelemetry,
      warningVehicles,
      criticalVehicles,
      overdueMaintenances,
      upcomingMaintenances,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
