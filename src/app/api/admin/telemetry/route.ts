import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET — Fetch telemetry logs with pagination
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vehicleId = searchParams.get('vehicleId');
    const take = Math.min(Number(searchParams.get('take')) || 50, 200);
    const skip = Number(searchParams.get('skip')) || 0;

    const where = vehicleId ? { vehicleId } : {};

    const [telemetries, total] = await Promise.all([
      prisma.telemetry.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take,
        skip,
        include: {
          vehicle: {
            select: { licensePlate: true, modelName: true },
          },
        },
      }),
      prisma.telemetry.count({ where }),
    ]);

    return NextResponse.json({ telemetries, total, take, skip });
  } catch (error: unknown) {
    console.error('Admin telemetry GET error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE — Clear all telemetry logs (optionally filtered by vehicleId)
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vehicleId = searchParams.get('vehicleId');

    const where = vehicleId ? { vehicleId } : {};
    const result = await prisma.telemetry.deleteMany({ where });

    return NextResponse.json({ success: true, deletedCount: result.count });
  } catch (error: unknown) {
    console.error('Admin telemetry DELETE error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
