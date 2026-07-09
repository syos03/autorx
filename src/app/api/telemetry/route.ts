import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Helper to get or seed a default vehicle if none exists
async function getOrCreateDefaultVehicle() {
  let vehicle = await prisma.vehicle.findFirst();
  if (!vehicle) {
    vehicle = await prisma.vehicle.create({
      data: {
        licensePlate: '30A-123.45',
        modelName: 'Honda City',
        currentTotalKm: 0,
        status: 'NORMAL',
        maintenances: {
          create: [
            { itemType: 'Thay nhớt động cơ', lastServiceKm: 0, intervalKm: 5000, status: 'PENDING' },
            { itemType: 'Thay lọc gió điều hòa', lastServiceKm: 0, intervalKm: 10000, status: 'PENDING' },
            { itemType: 'Kiểm tra phanh xe', lastServiceKm: 0, intervalKm: 8000, status: 'PENDING' },
          ],
        },
      },
    });
  }
  return vehicle;
}

export async function GET() {
  try {
    // If AWS API Gateway URL is configured, fetch from there
    if (process.env.NEXT_PUBLIC_API_URL) {
      try {
        const awsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/vehicles`);
        if (awsRes.ok) {
          const awsData = await awsRes.json();
          // Map AWS DynamoDB data back to the dashboard format if needed
          if (awsData.data && awsData.data.length > 0) {
            const vehicleObj = awsData.data[0];
            // Since AWS data might be raw, provide a mapped response
            return NextResponse.json({
              vehicle: {
                id: vehicleObj.vehicleId,
                modelName: "Smart Vehicle (AWS)",
                licensePlate: vehicleObj.vehicleId,
                currentTotalKm: 15000,
                status: vehicleObj.status || 'NORMAL',
              },
              telemetries: [
                {
                  id: "aws-1",
                  vehicleId: vehicleObj.vehicleId,
                  timestamp: new Date(vehicleObj.timestamp).toISOString(),
                  speed: vehicleObj.speed || 0,
                  engineTemp: 90, // mock or get from payload if available
                  batteryVoltage: vehicleObj.batteryLevel ? vehicleObj.batteryLevel / 10 + 4 : 12, // approx
                  isAbnormal: false
                }
              ]
            });
          }
        }
      } catch (err) {
        console.warn("Lỗi khi lấy dữ liệu từ AWS, fallback về dữ liệu cục bộ", err);
      }
    }

    // Fallback to Prisma Local Data
    const vehicle = await getOrCreateDefaultVehicle();

    // Fetch the 20 most recent telemetry records, sorted chronologically (ascending) for chart drawing
    const telemetries = await prisma.telemetry.findMany({
      where: { vehicleId: vehicle.id },
      orderBy: { timestamp: 'desc' },
      take: 20,
    });

    // Reverse to chronological order
    telemetries.reverse();

    return NextResponse.json({ vehicle, telemetries });
  } catch (error: unknown) {
    console.error('Error fetching telemetry:', error);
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

    // Calculate new accumulated ODO Km
    const newTotalKm = vehicle.currentTotalKm + (incrementKm || 0);

    // Save telemetry log to Database
    await prisma.telemetry.create({
      data: {
        vehicleId,
        speed: Number(speed),
        engineTemp: Number(engineTemp),
        batteryVoltage: Number(batteryVoltage),
        isAbnormal: engineTemp > 105 || batteryVoltage < 11.5,
      },
    });

    // Evaluate maintenance milestones
    const schedules = await prisma.maintenance.findMany({ where: { vehicleId } });
    let hasOverdue = false;
    let hasUpcoming = false;

    for (const schedule of schedules) {
      const kmDrivenSinceLast = newTotalKm - schedule.lastServiceKm;
      const kmRemaining = schedule.intervalKm - kmDrivenSinceLast;

      let newSchedStatus = 'PENDING';
      if (kmRemaining <= 0) {
        newSchedStatus = 'OVERDUE';
        hasOverdue = true;
      } else if (kmRemaining <= 500) {
        newSchedStatus = 'UPCOMING';
        hasUpcoming = true;
      }

      // Optimization: Only update if the status has actually changed
      if (schedule.status !== newSchedStatus) {
        await prisma.maintenance.update({
          where: { id: schedule.id },
          data: { status: newSchedStatus },
        });
      }
    }

    // Diagnostics Algorithm for overall vehicle status
    let vehicleStatus = 'NORMAL';
    if (engineTemp > 105 || batteryVoltage < 11.5) {
      vehicleStatus = 'CRITICAL';
    } else if (engineTemp > 98 || batteryVoltage < 11.8 || hasOverdue || hasUpcoming) {
      vehicleStatus = 'WARNING';
    }

    // Update vehicle metrics and status
    const updatedVehicle = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { currentTotalKm: newTotalKm, status: vehicleStatus },
    });

    return NextResponse.json({ success: true, vehicle: updatedVehicle });
  } catch (error: unknown) {
    console.error('Error recording telemetry:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
