import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export const dynamo = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

// Table names
export const TABLES = {
  VEHICLE: 'SmartVehicle_Vehicles',
  TELEMETRY: 'SmartVehicle_Telemetry',
  MAINTENANCE: 'SmartVehicle_Maintenance',
  USER: 'SmartVehicle_Users',
} as const;
