/**
 * Tạo tài khoản Admin mặc định trên DynamoDB
 * Chạy: node scripts/seed-admin.mjs
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});
const dynamo = DynamoDBDocumentClient.from(client);
const USER_TABLE = 'SmartVehicle_Users';

const email = 'admin@autorx.com';

// Check if admin already exists
const existing = await dynamo.send(new QueryCommand({
  TableName: USER_TABLE,
  IndexName: 'email-index',
  KeyConditionExpression: 'email = :email',
  ExpressionAttributeValues: { ':email': email },
}));

if ((existing.Items?.length || 0) > 0) {
  console.log('✅ Admin account already exists:', email);
  process.exit(0);
}

const hashedPassword = await bcrypt.hash('admin123', 12);
await dynamo.send(new PutCommand({
  TableName: USER_TABLE,
  Item: {
    id: uuidv4(),
    name: 'Admin A&K',
    email,
    password: hashedPassword,
    role: 'ADMIN',
    createdAt: new Date().toISOString(),
  },
}));

console.log('✅ Admin account created!');
console.log('   Email:', email);
console.log('   Password: admin123');
