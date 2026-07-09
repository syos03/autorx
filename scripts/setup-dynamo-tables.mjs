/**
 * Script tạo các DynamoDB tables cho SmartVehicle
 * Chạy: node scripts/setup-dynamo-tables.mjs
 */
import { DynamoDBClient, CreateTableCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function tableExists(tableName) {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    return true;
  } catch {
    return false;
  }
}

async function createTableIfNotExists(params) {
  const exists = await tableExists(params.TableName);
  if (exists) {
    console.log(`✓ Table "${params.TableName}" already exists, skipping.`);
    return;
  }
  await client.send(new CreateTableCommand(params));
  console.log(`✓ Created table: ${params.TableName}`);
}

const tables = [
  {
    TableName: 'SmartVehicle_Vehicles',
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'id', AttributeType: 'S' },
      { AttributeName: 'licensePlate', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'licensePlate-index',
        KeySchema: [{ AttributeName: 'licensePlate', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  },
  {
    // PK: vehicleId, SK: timestamp — phù hợp query range theo thời gian
    TableName: 'SmartVehicle_Telemetry',
    KeySchema: [
      { AttributeName: 'vehicleId', KeyType: 'HASH' },
      { AttributeName: 'timestamp', KeyType: 'RANGE' },
    ],
    AttributeDefinitions: [
      { AttributeName: 'vehicleId', AttributeType: 'S' },
      { AttributeName: 'timestamp', AttributeType: 'S' },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  },
  {
    // PK: vehicleId, SK: itemType
    TableName: 'SmartVehicle_Maintenance',
    KeySchema: [
      { AttributeName: 'vehicleId', KeyType: 'HASH' },
      { AttributeName: 'itemType', KeyType: 'RANGE' },
    ],
    AttributeDefinitions: [
      { AttributeName: 'vehicleId', AttributeType: 'S' },
      { AttributeName: 'itemType', AttributeType: 'S' },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  },
  {
    TableName: 'SmartVehicle_Users',
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    AttributeDefinitions: [
      { AttributeName: 'id', AttributeType: 'S' },
      { AttributeName: 'email', AttributeType: 'S' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'email-index',
        KeySchema: [{ AttributeName: 'email', KeyType: 'HASH' }],
        Projection: { ProjectionType: 'ALL' },
      },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  },
];

console.log('Setting up DynamoDB tables...\n');
for (const table of tables) {
  await createTableIfNotExists(table);
}
console.log('\nDone!');
