/**
 * AWS IoT Core MQTT Publisher
 * Publishes telemetry data to topic: autorx/telemetry
 * Authentication via X.509 certificates
 */

import { iot, mqtt } from 'aws-iot-device-sdk-v2';
import * as fs from 'fs';
import * as path from 'path';

const MQTT_TOPIC = 'autorx/telemetry';

export interface TelemetryPayload {
  vehicleId: string;
  speed: number;
  engineTemp: number;
  batteryVoltage: number;
  incrementKm: number;
  timestamp: string;
}

function getCertPath(filename: string): string {
  return path.join(process.cwd(), 'certs', filename);
}

function certsExist(): boolean {
  try {
    const certFile = process.env.IOT_CERT_FILE || 'device.cert.pem';
    const keyFile = process.env.IOT_KEY_FILE || 'device.private.key';
    const caFile = process.env.IOT_CA_FILE || 'root-CA.crt';
    return (
      fs.existsSync(getCertPath(certFile)) &&
      fs.existsSync(getCertPath(keyFile)) &&
      fs.existsSync(getCertPath(caFile))
    );
  } catch {
    return false;
  }
}

export async function publishTelemetry(payload: TelemetryPayload): Promise<void> {
  const endpoint = process.env.AWS_IOT_ENDPOINT;

  if (!endpoint) {
    throw new Error('AWS_IOT_ENDPOINT is not configured in environment variables.');
  }

  if (!certsExist()) {
    throw new Error(
      'IoT certificates not found in /certs directory. ' +
      'Expected: device.cert.pem, device.private.key, root-CA.crt'
    );
  }

  const certFile = process.env.IOT_CERT_FILE || 'device.cert.pem';
  const keyFile = process.env.IOT_KEY_FILE || 'device.private.key';
  const caFile = process.env.IOT_CA_FILE || 'root-CA.crt';
  const clientId = process.env.IOT_CLIENT_ID || `autorx-simulator-${Date.now()}`;

  const config = iot.AwsIotMqttConnectionConfigBuilder.new_mtls_builder_from_path(
    getCertPath(certFile),
    getCertPath(keyFile)
  )
    .with_certificate_authority_from_path(undefined, getCertPath(caFile))
    .with_clean_session(true)
    .with_client_id(clientId)
    .with_endpoint(endpoint)
    .with_port(8883)
    .build();

  const client = new mqtt.MqttClient();
  const connection = client.new_connection(config);

  await connection.connect();

  try {
    await connection.publish(
      MQTT_TOPIC,
      JSON.stringify(payload),
      mqtt.QoS.AtLeastOnce
    );
  } finally {
    await connection.disconnect();
  }
}
