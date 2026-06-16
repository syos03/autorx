import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDiagnosticAdvice } from '@/lib/gemini';

export async function GET() {
  try {
    const vehicle = await prisma.vehicle.findFirst();
    if (!vehicle) {
      // Return empty list if no vehicle created yet
      return NextResponse.json({
        vehicle: null,
        maintenances: [],
        latestTelemetry: null,
        aiAdvice: 'Hệ thống chưa có dữ liệu xe.',
      });
    }

    // Fetch all maintenance tasks
    const maintenances = await prisma.maintenance.findMany({
      where: { vehicleId: vehicle.id },
    });

    // Fetch latest telemetry for live reading
    const latestTelemetry = await prisma.telemetry.findFirst({
      where: { vehicleId: vehicle.id },
      orderBy: { timestamp: 'desc' },
    });

    const overdueNames = maintenances.filter(m => m.status === 'OVERDUE').map(m => m.itemType);
    const upcomingNames = maintenances.filter(m => m.status === 'UPCOMING').map(m => m.itemType);

    // Generate AI Diagnostic Advice if vehicle is not in NORMAL status or has overdue/upcoming tasks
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

    return NextResponse.json({
      vehicle,
      maintenances,
      latestTelemetry,
      aiAdvice,
    });
  } catch (error: unknown) {
    console.error('Error in maintenance API:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Reset/Log completed maintenance task
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { maintenanceId } = body;

    if (!maintenanceId) {
      return NextResponse.json({ error: 'Thiếu ID hạng mục bảo dưỡng' }, { status: 400 });
    }

    const maintenance = await prisma.maintenance.findUnique({
      where: { id: maintenanceId },
      include: { vehicle: true },
    });

    if (!maintenance) {
      return NextResponse.json({ error: 'Không tìm thấy hạng mục bảo dưỡng' }, { status: 404 });
    }

    // Set lastServiceKm to current odometer and status back to PENDING
    const updated = await prisma.maintenance.update({
      where: { id: maintenanceId },
      data: {
        lastServiceKm: maintenance.vehicle.currentTotalKm,
        status: 'PENDING',
      },
    });

    // Re-evaluate overall vehicle status after service completion
    const allMaintenances = await prisma.maintenance.findMany({
      where: { vehicleId: maintenance.vehicleId },
    });
    const hasOverdue = allMaintenances.some(m => m.status === 'OVERDUE');
    const hasUpcoming = allMaintenances.some(m => m.status === 'UPCOMING');

    const latestTelemetry = await prisma.telemetry.findFirst({
      where: { vehicleId: maintenance.vehicleId },
      orderBy: { timestamp: 'desc' },
    });

    let newVehicleStatus = 'NORMAL';
    if (latestTelemetry) {
      if (latestTelemetry.engineTemp > 105 || latestTelemetry.batteryVoltage < 11.5) {
        newVehicleStatus = 'CRITICAL';
      } else if (
        latestTelemetry.engineTemp > 98 || 
        latestTelemetry.batteryVoltage < 11.8 || 
        hasOverdue || 
        hasUpcoming
      ) {
        newVehicleStatus = 'WARNING';
      }
    } else if (hasOverdue || hasUpcoming) {
      newVehicleStatus = 'WARNING';
    }

    if (maintenance.vehicle.status !== newVehicleStatus) {
      await prisma.vehicle.update({
        where: { id: maintenance.vehicleId },
        data: { status: newVehicleStatus },
      });
    }

    return NextResponse.json({ success: true, maintenance: updated });
  } catch (error: unknown) {
    console.error('Error resetting maintenance:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
