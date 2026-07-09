/**
 * deploy-lambda.mjs
 * Deploy toàn bộ pipeline: SQS → Lambda → DynamoDB trigger
 * Chạy: node scripts/deploy-lambda.mjs
 *
 * Yêu cầu: AWS CLI đã cấu hình, IAM user có quyền:
 *   sqs:*, lambda:*, iam:*, iot:*
 */

import {
  SQSClient, CreateQueueCommand, GetQueueAttributesCommand,
} from '@aws-sdk/client-sqs';
import {
  LambdaClient, CreateFunctionCommand,
  CreateEventSourceMappingCommand, GetFunctionCommand, UpdateFunctionCodeCommand,
} from '@aws-sdk/client-lambda';
import {
  IAMClient, CreateRoleCommand, AttachRolePolicyCommand,
  GetRoleCommand, PutRolePolicyCommand,
} from '@aws-sdk/client-iam';
import {
  IoTClient, CreateTopicRuleCommand, GetTopicRuleCommand,
} from '@aws-sdk/client-iot';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { readFileSync } from 'fs';

// Load .env thủ công (không cần dotenv package)
try {
  const envContent = readFileSync('.env', 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
} catch { /* .env không bắt buộc */ }

const REGION       = process.env.AWS_REGION || 'ap-southeast-1';
const ACCOUNT_ID   = process.env.AWS_ACCOUNT_ID; // Cần thêm vào .env

const NAMES = {
  role:        'AutoRxTelemetryLambdaRole',
  dlq:         'AutoRxTelemetryDLQ',
  queue:       'AutoRxTelemetryQueue',
  lambda:      'AutoRxTelemetryProcessor',
  iotRule:     'AutoRxTelemetryRule',
  iotTopic:    'autorx/telemetry',
};

const sqs    = new SQSClient({ region: REGION });
const lambda = new LambdaClient({ region: REGION });
const iam    = new IAMClient({ region: REGION });
const iot    = new IoTClient({ region: REGION });

// ----------------------------------------------------------------
// 1. Tạo IAM Role cho Lambda
// ----------------------------------------------------------------
async function ensureIamRole() {
  console.log('\n[1/5] IAM Role...');

  let roleArn;
  try {
    const res = await iam.send(new GetRoleCommand({ RoleName: NAMES.role }));
    roleArn = res.Role.Arn;
    console.log(`  ✓ Role đã tồn tại: ${roleArn}`);
  } catch {
    const trustPolicy = {
      Version: '2012-10-17',
      Statement: [{
        Effect: 'Allow',
        Principal: { Service: 'lambda.amazonaws.com' },
        Action: 'sts:AssumeRole',
      }],
    };

    const res = await iam.send(new CreateRoleCommand({
      RoleName: NAMES.role,
      AssumeRolePolicyDocument: JSON.stringify(trustPolicy),
      Description: 'Role for Lambda telemetry processor - AutoRx',
    }));
    roleArn = res.Role.Arn;
    console.log(`  ✓ Đã tạo Role: ${roleArn}`);
  }

  // Attach managed policies
  const policies = [
    'arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole', // CloudWatch Logs
    'arn:aws:iam::aws:policy/service-role/AWSLambdaSQSQueueExecutionRole', // SQS trigger
    'arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess', // DynamoDB
  ];
  for (const PolicyArn of policies) {
    await iam.send(new AttachRolePolicyCommand({ RoleName: NAMES.role, PolicyArn }));
  }

  // Inline policy: cho phép SQS SendMessage từ IoT Rule
  await iam.send(new PutRolePolicyCommand({
    RoleName: NAMES.role,
    PolicyName: 'autorx-sqs-access',
    PolicyDocument: JSON.stringify({
      Version: '2012-10-17',
      Statement: [{
        Effect: 'Allow',
        Action: ['sqs:SendMessage', 'sqs:ReceiveMessage', 'sqs:DeleteMessage', 'sqs:GetQueueAttributes'],
        Resource: `arn:aws:sqs:${REGION}:${ACCOUNT_ID}:${NAMES.queue}`,
      }],
    }),
  }));

  console.log('  ✓ Policies attached');

  // Chờ role propagate (IAM eventual consistency)
  console.log('  ⏳ Chờ IAM propagate (10s)...');
  await sleep(10000);

  return roleArn;
}

// ----------------------------------------------------------------
// 2. Tạo SQS DLQ + Main Queue
// ----------------------------------------------------------------
async function ensureSqsQueues() {
  console.log('\n[2/5] SQS Queues...');

  // DLQ trước
  let dlqUrl, dlqArn;
  try {
    const res = await sqs.send(new GetQueueAttributesCommand({
      QueueUrl: `https://sqs.${REGION}.amazonaws.com/${ACCOUNT_ID}/${NAMES.dlq}`,
      AttributeNames: ['QueueArn'],
    }));
    dlqArn = res.Attributes.QueueArn;
    dlqUrl = `https://sqs.${REGION}.amazonaws.com/${ACCOUNT_ID}/${NAMES.dlq}`;
    console.log(`  ✓ DLQ đã tồn tại: ${dlqArn}`);
  } catch {
    const res = await sqs.send(new CreateQueueCommand({
      QueueName: NAMES.dlq,
      Attributes: { MessageRetentionPeriod: '1209600' }, // 14 ngày
    }));
    dlqUrl = res.QueueUrl;
    const attrRes = await sqs.send(new GetQueueAttributesCommand({
      QueueUrl: dlqUrl, AttributeNames: ['QueueArn'],
    }));
    dlqArn = attrRes.Attributes.QueueArn;
    console.log(`  ✓ Đã tạo DLQ: ${dlqArn}`);
  }

  // Main Queue
  let queueUrl, queueArn;
  try {
    const res = await sqs.send(new GetQueueAttributesCommand({
      QueueUrl: `https://sqs.${REGION}.amazonaws.com/${ACCOUNT_ID}/${NAMES.queue}`,
      AttributeNames: ['QueueArn'],
    }));
    queueArn = res.Attributes.QueueArn;
    queueUrl = `https://sqs.${REGION}.amazonaws.com/${ACCOUNT_ID}/${NAMES.queue}`;
    console.log(`  ✓ Queue đã tồn tại: ${queueArn}`);
  } catch {
    const redrivePolicy = JSON.stringify({
      deadLetterTargetArn: dlqArn,
      maxReceiveCount: 3, // Retry 3 lần trước khi vào DLQ
    });

    const res = await sqs.send(new CreateQueueCommand({
      QueueName: NAMES.queue,
      Attributes: {
        VisibilityTimeout:      '60',   // Lambda timeout + buffer
        MessageRetentionPeriod: '86400', // 1 ngày
        RedrivePolicy:          redrivePolicy,
      },
    }));
    queueUrl = res.QueueUrl;
    const attrRes = await sqs.send(new GetQueueAttributesCommand({
      QueueUrl: queueUrl, AttributeNames: ['QueueArn'],
    }));
    queueArn = attrRes.Attributes.QueueArn;
    console.log(`  ✓ Đã tạo Queue: ${queueArn}`);
  }

  return { queueUrl, queueArn, dlqArn };
}

// ----------------------------------------------------------------
// 3. Build và Deploy Lambda
// ----------------------------------------------------------------
async function deployLambda(roleArn) {
  console.log('\n[3/5] Lambda Function...');

  const lambdaDir = path.resolve('lambda/telemetry-processor');

  // Cài dependencies
  console.log('  📦 Cài npm dependencies...');
  execSync('npm install --omit=dev', { cwd: lambdaDir, stdio: 'inherit' });

  // Zip package (dùng PowerShell Compress-Archive)
  const zipPath = path.resolve('lambda/telemetry-processor.zip');
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  console.log('  🗜  Tạo zip package...');
  execSync(
    `Compress-Archive -Path "${lambdaDir}\\*" -DestinationPath "${zipPath}" -Force`,
    { shell: 'powershell.exe', stdio: 'inherit' }
  );

  const zipBuffer = fs.readFileSync(zipPath);
  console.log(`  ✓ Package size: ${(zipBuffer.length / 1024).toFixed(1)} KB`);

  // Kiểm tra Lambda đã tồn tại chưa
  let functionArn;
  try {
    const res = await lambda.send(new GetFunctionCommand({ FunctionName: NAMES.lambda }));
    functionArn = res.Configuration.FunctionArn;
    console.log(`  🔄 Lambda đã tồn tại, đang update code...`);
    await lambda.send(new UpdateFunctionCodeCommand({
      FunctionName: NAMES.lambda,
      ZipFile: zipBuffer,
    }));
    console.log(`  ✓ Đã update Lambda: ${functionArn}`);
  } catch {
    const res = await lambda.send(new CreateFunctionCommand({
      FunctionName:  NAMES.lambda,
      Runtime:       'nodejs22.x',
      Role:          roleArn,
      Handler:       'index.handler',
      Code:          { ZipFile: zipBuffer },
      Timeout:       30,
      MemorySize:    256,
      Description:   'AutoRx - Process telemetry from SQS (IoT Core -> SQS -> Lambda -> DynamoDB)',
      Environment: {
        Variables: {
          AWS_REGION_OVERRIDE: REGION, // Tránh conflict với reserved env var
        },
      },
    }));
    functionArn = res.FunctionArn;
    console.log(`  ✓ Đã tạo Lambda: ${functionArn}`);

    // Chờ Lambda active
    console.log('  ⏳ Chờ Lambda active (5s)...');
    await sleep(5000);
  }

  return functionArn;
}

// ----------------------------------------------------------------
// 4. Kết nối SQS → Lambda (Event Source Mapping)
// ----------------------------------------------------------------
async function connectSqsToLambda(queueArn) {
  console.log('\n[4/5] SQS → Lambda Event Source Mapping...');

  try {
    await lambda.send(new CreateEventSourceMappingCommand({
      EventSourceArn:            queueArn,
      FunctionName:              NAMES.lambda,
      BatchSize:                 10,    // Xử lý tối đa 10 message/lần
      MaximumBatchingWindowInSeconds: 5, // Đợi tối đa 5s để gom batch
      FunctionResponseTypes:     ['ReportBatchItemFailures'], // Partial batch failure
    }));
    console.log('  ✓ Đã tạo Event Source Mapping');
  } catch (err) {
    if (err.name === 'ResourceConflictException') {
      console.log('  ✓ Event Source Mapping đã tồn tại');
    } else {
      throw err;
    }
  }
}

// ----------------------------------------------------------------
// 5. Tạo IoT Rule: autorx/telemetry → SQS
// ----------------------------------------------------------------
async function ensureIotRule(queueArn, queueUrl) {
  console.log('\n[5/5] IoT Rule...');

  // IoT Rule cần role riêng với trust policy cho iot.amazonaws.com
  const iotRoleName = 'AutoRxIoTRuleRole';
  let iotRoleArn;

  try {
    const res = await iam.send(new GetRoleCommand({ RoleName: iotRoleName }));
    iotRoleArn = res.Role.Arn;
    console.log(`  ✓ IoT Role đã tồn tại: ${iotRoleArn}`);
  } catch {
    const trustPolicy = {
      Version: '2012-10-17',
      Statement: [{
        Effect: 'Allow',
        Principal: { Service: 'iot.amazonaws.com' },
        Action: 'sts:AssumeRole',
      }],
    };
    const res = await iam.send(new CreateRoleCommand({
      RoleName: iotRoleName,
      AssumeRolePolicyDocument: JSON.stringify(trustPolicy),
      Description: 'Role for IoT Rule to send messages to SQS - AutoRx',
    }));
    iotRoleArn = res.Role.Arn;

    // Inline policy: cho phép SQS SendMessage
    await iam.send(new PutRolePolicyCommand({
      RoleName: iotRoleName,
      PolicyName: 'autorx-iot-sqs-send',
      PolicyDocument: JSON.stringify({
        Version: '2012-10-17',
        Statement: [{
          Effect: 'Allow',
          Action: 'sqs:SendMessage',
          Resource: queueArn,
        }],
      }),
    }));

    console.log(`  ✓ Đã tạo IoT Role: ${iotRoleArn}`);
    console.log('  ⏳ Chờ IAM propagate (15s)...');
    await sleep(15000);
  }

  try {
    await iot.send(new GetTopicRuleCommand({ ruleName: NAMES.iotRule }));
    console.log(`  ✓ IoT Rule đã tồn tại: ${NAMES.iotRule}`);
    return;
  } catch { /* không tồn tại, tạo mới */ }

  await iot.send(new CreateTopicRuleCommand({
    ruleName: NAMES.iotRule,
    topicRulePayload: {
      sql:          `SELECT * FROM '${NAMES.iotTopic}'`,
      description:  'Forward autorx/telemetry messages to SQS for Lambda processing',
      actions: [{
        sqs: {
          queueUrl:  queueUrl,
          roleArn:   iotRoleArn,
          useBase64: false,
        },
      }],
      errorAction: {
        sqs: {
          queueUrl:  `https://sqs.${REGION}.amazonaws.com/${ACCOUNT_ID}/${NAMES.dlq}`,
          roleArn:   iotRoleArn,
          useBase64: false,
        },
      },
      ruleDisabled: false,
    },
  }));

  console.log(`  ✓ Đã tạo IoT Rule: ${NAMES.iotRule}`);
}

// ----------------------------------------------------------------
// Main
// ----------------------------------------------------------------
async function main() {
  if (!ACCOUNT_ID) {
    console.error('❌ Thiếu AWS_ACCOUNT_ID trong .env');
    console.error('   Thêm vào .env: AWS_ACCOUNT_ID=123456789012');
    process.exit(1);
  }

  console.log('🚀 Deploying AutoRx Lambda Pipeline...');
  console.log(`   Region:     ${REGION}`);
  console.log(`   Account ID: ${ACCOUNT_ID}`);

  try {
    const roleArn                    = await ensureIamRole();
    const { queueArn, queueUrl }     = await ensureSqsQueues();
    await deployLambda(roleArn);
    await connectSqsToLambda(queueArn);
    await ensureIotRule(queueArn, queueUrl);

    console.log('\n✅ Deploy thành công!');
    console.log('\n📋 Pipeline:');
    console.log(`   IoT Topic  : ${NAMES.iotTopic}`);
    console.log(`   IoT Rule   : ${NAMES.iotRule}`);
    console.log(`   SQS Queue  : ${NAMES.queue}`);
    console.log(`   SQS DLQ    : ${NAMES.dlq}`);
    console.log(`   Lambda     : ${NAMES.lambda}`);
    console.log('\n💡 Test: gửi telemetry từ Simulator, kiểm tra CloudWatch Logs của Lambda');
  } catch (err) {
    console.error('\n❌ Deploy thất bại:', err.message);
    console.error(err);
    process.exit(1);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

main();
