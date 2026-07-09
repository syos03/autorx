import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iot from 'aws-cdk-lib/aws-iot';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as lambdaEventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as path from 'path';

export class InfrastructureStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. Database (DynamoDB)
    const vehicleTable = new dynamodb.Table(this, 'VehicleDataTable', {
      partitionKey: { name: 'vehicleId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST, // Cost effective
      removalPolicy: cdk.RemovalPolicy.DESTROY, // For dev only
    });

    // 2. Monitoring (SNS)
    const alertTopic = new sns.Topic(this, 'AlertTopic', {
      displayName: 'Smart Vehicle Alert Topic',
    });

    // 3. Queue (SQS)
    const telemetryQueue = new sqs.Queue(this, 'TelemetryQueue', {
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(1),
    });

    // 4. IoT Core (Rule to SQS)
    const iotSql = "SELECT * FROM 'telemetry/#'";
    
    // Create an IAM role for IoT Rule to send messages to SQS
    const iotRole = new iam.Role(this, 'IoTRole', {
      assumedBy: new iam.ServicePrincipal('iot.amazonaws.com'),
    });
    telemetryQueue.grantSendMessages(iotRole);

    const iotRule = new iot.CfnTopicRule(this, 'TelemetryRule', {
      topicRulePayload: {
        sql: iotSql,
        actions: [{
          sqs: {
            queueUrl: telemetryQueue.queueUrl,
            roleArn: iotRole.roleArn,
          },
        }],
        ruleDisabled: false,
      },
    });

    // 5. Compute (Lambda - Telemetry Processor)
    const telemetryProcessor = new lambda.Function(this, 'TelemetryProcessor', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/telemetry-processor')),
      environment: {
        TABLE_NAME: vehicleTable.tableName,
        TOPIC_ARN: alertTopic.topicArn,
      },
    });
    
    // Permissions and Trigger for Telemetry Processor
    vehicleTable.grantReadWriteData(telemetryProcessor);
    alertTopic.grantPublish(telemetryProcessor);
    telemetryProcessor.addEventSource(new lambdaEventSources.SqsEventSource(telemetryQueue, {
      batchSize: 10,
    }));

    // 6. Compute (Lambda - API Handler)
    const apiHandler = new lambda.Function(this, 'ApiHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/api-handler')),
      environment: {
        TABLE_NAME: vehicleTable.tableName,
      },
    });
    vehicleTable.grantReadData(apiHandler);

    // 7. Auth (Cognito)
    const userPool = new cognito.UserPool(this, 'VehicleUserPool', {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    const userPoolClient = userPool.addClient('WebClient', {
      generateSecret: false,
    });

    // 8. API Gateway
    const api = new apigateway.RestApi(this, 'VehicleApi', {
      restApiName: 'Smart Vehicle Service',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
      },
    });
    const auth = new apigateway.CognitoUserPoolsAuthorizer(this, 'ApiAuthorizer', {
      cognitoUserPools: [userPool],
    });
    const vehiclesResource = api.root.addResource('vehicles');
    vehiclesResource.addMethod('GET', new apigateway.LambdaIntegration(apiHandler), {
      authorizer: auth,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // 9. Frontend (S3 & CloudFront)
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    
    const cloudfrontOAI = new cloudfront.OriginAccessIdentity(this, 'CloudFrontOAI');
    websiteBucket.grantRead(cloudfrontOAI);

    const distribution = new cloudfront.Distribution(this, 'WebsiteDistribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket, { originAccessIdentity: cloudfrontOAI }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
      defaultRootObject: 'index.html',
    });

    // 10. Outputs
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
    new cdk.CfnOutput(this, 'CloudFrontUrl', { value: distribution.distributionDomainName });
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId });
    new cdk.CfnOutput(this, 'S3BucketName', { value: websiteBucket.bucketName });
  }
}
