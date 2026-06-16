import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const totalVehicles = await prisma.vehicle.count();
    const totalTelemetry = await prisma.telemetry.count();
    const warningVehicles = await prisma.vehicle.count({
      where: { status: 'WARNING' },
    });
    const criticalVehicles = await prisma.vehicle.count({
      where: { status: 'CRITICAL' },
    });
    const overdueMaintenances = await prisma.maintenance.count({
      where: { status: 'OVERDUE' },
    });
    const upcomingMaintenances = await prisma.maintenance.count({
      where: { status: 'UPCOMING' },
    });

    return NextResponse.json({
      totalVehicles,
      totalTelemetry,
      warningVehicles,
      criticalVehicles,
      overdueMaintenances,
      upcomingMaintenances,
    });
  } catch (error: unknown) {
    console.error('Admin stats error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
