import { NextResponse } from 'next/server';
import { publishTelemetry } from '@/lib/iot-publisher';

const DEFAULT_VEHICLE_ID = 'default-vehicle-001';

/**
 * POST /api/telemetry/publish
 * Receives telemetry from simulator UI and publishes to AWS IoT Core
 * via MQTT over TLS (X.509 certificate auth) on topic: autorx/telemetry
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { speed, engineTemp, batteryVoltage, incrementKm } = body;

    if (speed === undefined || engineTemp === undefined || batteryVoltage === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: speed, engineTemp, batteryVoltage' },
        { status: 400 }
      );
    }

    const payload = {
      vehicleId: DEFAULT_VEHICLE_ID,
      speed: Number(speed),
      engineTemp: Number(engineTemp),
      batteryVoltage: Number(batteryVoltage),
      incrementKm: Number(incrementKm ?? 0),
      timestamp: new Date().toISOString(),
    };

    await publishTelemetry(payload);

    return NextResponse.json({
      success: true,
      topic: 'autorx/telemetry',
      payload,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
