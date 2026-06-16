import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT — Update a specific vehicle
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { licensePlate, modelName, currentTotalKm, status } = body;

    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      return NextResponse.json({ error: 'Không tìm thấy xe' }, { status: 404 });
    }

    // Check duplicate license plate (excluding current vehicle)
    if (licensePlate && licensePlate !== vehicle.licensePlate) {
      const existing = await prisma.vehicle.findUnique({
        where: { licensePlate },
      });
      if (existing) {
        return NextResponse.json(
          { error: 'Biển số xe đã tồn tại trong hệ thống' },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(licensePlate && { licensePlate }),
        ...(modelName && { modelName }),
        ...(currentTotalKm !== undefined && { currentTotalKm: Number(currentTotalKm) }),
        ...(status && { status }),
      },
    });

    return NextResponse.json({ success: true, vehicle: updated });
  } catch (error: unknown) {
    console.error('Admin vehicle PUT error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE — Delete a vehicle and all related data
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      return NextResponse.json({ error: 'Không tìm thấy xe' }, { status: 404 });
    }

    // Delete related records first (SQLite doesn't support CASCADE by default)
    await prisma.telemetry.deleteMany({ where: { vehicleId: id } });
    await prisma.maintenance.deleteMany({ where: { vehicleId: id } });
    await prisma.vehicle.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Admin vehicle DELETE error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
