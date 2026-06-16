import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET — List all vehicles with related counts
export async function GET() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      include: {
        _count: {
          select: {
            telemetries: true,
            maintenances: true,
          },
        },
        maintenances: {
          select: {
            id: true,
            itemType: true,
            lastServiceKm: true,
            intervalKm: true,
            status: true,
          },
        },
      },
      orderBy: { licensePlate: 'asc' },
    });

    return NextResponse.json({ vehicles });
  } catch (error: unknown) {
    console.error('Admin vehicles GET error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST — Create a new vehicle
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licensePlate, modelName, currentTotalKm } = body;

    if (!licensePlate || !modelName) {
      return NextResponse.json(
        { error: 'Biển số và tên xe là bắt buộc' },
        { status: 400 }
      );
    }

    // Check duplicate license plate
    const existing = await prisma.vehicle.findUnique({
      where: { licensePlate },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Biển số xe đã tồn tại trong hệ thống' },
        { status: 409 }
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        licensePlate,
        modelName,
        currentTotalKm: Number(currentTotalKm) || 0,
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

    return NextResponse.json({ success: true, vehicle });
  } catch (error: unknown) {
    console.error('Admin vehicles POST error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
