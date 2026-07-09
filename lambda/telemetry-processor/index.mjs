/**
 * Lambda Telemetry Processor
 *
 * Trigger:  SQS Queue (autorx-telemetry-queue)
 * Source:   AWS IoT Core → IoT Rule → SQS → Lambda
 * Topic:    autorx/telemetry
 *
 * Mỗi SQS message body là JSON payload từ IoT Core:
 * {
 *   vehicleId: string,
 *   speed: number,
 *   engineTemp: number,
 *   batteryVoltage: number,
 *   incrementKm: number,
 *   timestamp: string
 * }
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';

// --- DynamoDB setup (dùng IAM Role của Lambda, không cần key cứng) ---
const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-southeast-1' });
const dynamo = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const TABLES = {
  VEHICLE:     'SmartVehicle_Vehicles',
  TELEMETRY:   'SmartVehicle_Telemetry',
  MAINTENANCE: 'SmartVehicle_Maintenance',
};

// --- Thresholds ---
const THRESHOLD = {
  ENGINE_CRITICAL:  105,
  ENGINE_WARNING:    98,
  BATTERY_CRITICAL:  11.5,
  BATTERY_WARNING:   11.8,
  MAINTENANCE_UPCOMING_KM: 500,
};

// ----------------------------------------------------------------
// Handler chính — Lambda nhận batch records từ SQS
// ----------------------------------------------------------------
export const handler = async (event) => {
  console.log(`Processing ${event.Records.length} SQS record(s)`);

  // Xử lý từng record trong batch
  // itemIdentifier dùng để partial batch failure — Lambda chỉ retry record lỗi
  const batchItemFailures = [];

  for (const record of event.Records) {
    try {
      const payload = parsePayload(record.body);
      await processTelemetry(payload);
      console.log(`[OK] messageId=${record.messageId} vehicleId=${payload.vehicleId}`);
    } catch (err) {
      console.error(`[FAIL] messageId=${record.messageId}`, err);
      // Trả về messageId để SQS retry chỉ record này, không retry cả batch
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures };
};

// ----------------------------------------------------------------
// Parse SQS message body
// IoT Rule gửi payload gốc làm body của SQS message
// ----------------------------------------------------------------
function parsePayload(body) {
  const data = typeof body === 'string' ? JSON.parse(body) : body;

  const vehicleId    = data.vehicleId    ?? 'default-vehicle-001';
  const speed        = Number(data.speed        ?? 0);
  const engineTemp   = Number(data.engineTemp   ?? 0);
  const batteryVoltage = Number(data.batteryVoltage ?? 0);
  const incrementKm  = Number(data.incrementKm  ?? 0);
  const timestamp    = data.timestamp ?? new Date().toISOString();

  if (!vehicleId) throw new Error('Missing vehicleId in payload');

  return { vehicleId, speed, engineTemp, batteryVoltage, incrementKm, timestamp };
}

// ----------------------------------------------------------------
// Core processing logic
// ----------------------------------------------------------------
async function processTelemetry({ vehicleId, speed, engineTemp, batteryVoltage, incrementKm, timestamp }) {
  // 1. Lấy thông tin xe hiện tại
  const vehicle = await getVehicle(vehicleId);
  const newTotalKm = (vehicle.currentTotalKm || 0) + incrementKm;

  // 2. Xác định isAbnormal
  const isAbnormal = engineTemp > THRESHOLD.ENGINE_CRITICAL || batteryVoltage < THRESHOLD.BATTERY_CRITICAL;

  // 3. Lưu telemetry record
  await dynamo.send(new PutCommand({
    TableName: TABLES.TELEMETRY,
    Item: {
      vehicleId,
      timestamp,
      id: randomUUID(),
      speed,
      engineTemp,
      batteryVoltage,
      isAbnormal,
    },
  }));

  // 4. Cập nhật trạng thái maintenance schedules
  const { hasOverdue, hasUpcoming } = await evaluateMaintenance(vehicleId, newTotalKm);

  // 5. Tính vehicleStatus
  const vehicleStatus = computeVehicleStatus(
    engineTemp, batteryVoltage, hasOverdue, hasUpcoming
  );

  // 6. Cập nhật Vehicle
  await dynamo.send(new UpdateCommand({
    TableName: TABLES.VEHICLE,
    Key: { id: vehicleId },
    UpdateExpression: 'SET currentTotalKm = :km, #s = :status, lastUpdated = :ts',
    ExpressionAttributeNames: { '#s': 'status' },
    ExpressionAttributeValues: {
      ':km':     newTotalKm,
      ':status': vehicleStatus,
      ':ts':     timestamp,
    },
  }));

  console.log(`Vehicle ${vehicleId} → status=${vehicleStatus}, odo=${newTotalKm}km, abnormal=${isAbnormal}`);
}

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------
async function getVehicle(vehicleId) {
  const res = await dynamo.send(new GetCommand({
    TableName: TABLES.VEHICLE,
    Key: { id: vehicleId },
  }));
  if (!res.Item) throw new Error(`Vehicle not found: ${vehicleId}`);
  return res.Item;
}

async function evaluateMaintenance(vehicleId, newTotalKm) {
  const res = await dynamo.send(new QueryCommand({
    TableName: TABLES.MAINTENANCE,
    KeyConditionExpression: 'vehicleId = :vid',
    ExpressionAttributeValues: { ':vid': vehicleId },
  }));

  const schedules = res.Items || [];
  let hasOverdue = false;
  let hasUpcoming = false;

  for (const schedule of schedules) {
    const kmDrivenSinceLast = newTotalKm - (schedule.lastServiceKm || 0);
    const kmRemaining = schedule.intervalKm - kmDrivenSinceLast;

    let newStatus = 'PENDING';
    if (kmRemaining <= 0) {
      newStatus = 'OVERDUE';
      hasOverdue = true;
    } else if (kmRemaining <= THRESHOLD.MAINTENANCE_UPCOMING_KM) {
      newStatus = 'UPCOMING';
      hasUpcoming = true;
    }

    if (schedule.status !== newStatus) {
      await dynamo.send(new UpdateCommand({
        TableName: TABLES.MAINTENANCE,
        Key: { vehicleId, itemType: schedule.itemType },
        UpdateExpression: 'SET #s = :s',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':s': newStatus },
      }));
    }
  }

  return { hasOverdue, hasUpcoming };
}

function computeVehicleStatus(engineTemp, batteryVoltage, hasOverdue, hasUpcoming) {
  if (engineTemp > THRESHOLD.ENGINE_CRITICAL || batteryVoltage < THRESHOLD.BATTERY_CRITICAL) {
    return 'CRITICAL';
  }
  if (
    engineTemp > THRESHOLD.ENGINE_WARNING ||
    batteryVoltage < THRESHOLD.BATTERY_WARNING ||
    hasOverdue ||
    hasUpcoming
  ) {
    return 'WARNING';
  }
  return 'NORMAL';
}
