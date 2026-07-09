const { mqtt, io, iot } = require('aws-iot-device-sdk-v2');

// Configuration
const endpoint = process.env.AWS_IOT_ENDPOINT || "a3hspakfqoxsrp-ats.iot.ap-southeast-1.amazonaws.com";
const certPath = "./certs/certificate.pem.crt";
const keyPath = "./certs/private.pem.key";
const rootCaPath = "./certs/AmazonRootCA1.pem";
const clientId = "VehicleSimulator123";
const topic = "telemetry/vehicle123";

async function execute_session() {
    console.log("Setting up MQTT connection...");

    let client_bootstrap = new io.ClientBootstrap();
    let config_builder = iot.AwsIotMqttConnectionConfigBuilder.new_mtls_builder_from_path(certPath, keyPath);

    config_builder.with_certificate_authority_from_path(undefined, rootCaPath);
    config_builder.with_clean_session(false);
    config_builder.with_client_id(clientId);
    config_builder.with_endpoint(endpoint);

    const config = config_builder.build();
    const client = new mqtt.MqttClient(client_bootstrap);
    const connection = client.new_connection(config);

    console.log("Connecting to AWS IoT Core...");
    await connection.connect();
    console.log("Connected!");

    // Simulate vehicle data
    setInterval(async () => {
        const payload = {
            vehicleId: "vehicle123",
            timestamp: Date.now(),
            latitude: 10.762622 + (Math.random() - 0.5) * 0.01,
            longitude: 106.660172 + (Math.random() - 0.5) * 0.01,
            speed: Math.floor(Math.random() * 80),
            batteryLevel: Math.floor(Math.random() * 100),
            status: "active"
        };

        const jsonPayload = JSON.stringify(payload);

        console.log(`Publishing message to topic ${topic}: ${jsonPayload}`);
        await connection.publish(topic, jsonPayload, mqtt.QoS.AtLeastOnce);
    }, 5000); // Publish every 5 seconds
}

execute_session().catch((error) => {
    console.error("Error occurred:", error);
    process.exit(1);
});
