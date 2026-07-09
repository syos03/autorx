# IoT Certificates

Place your AWS IoT Core X.509 certificates here.

## Required files

| File | Description |
|------|-------------|
| `device.cert.pem` | Device certificate |
| `device.private.key` | Device private key |
| `root-CA.crt` | AWS Root CA certificate |

## How to get certificates

1. Go to AWS IoT Core Console → Manage → Things → Create a Thing
2. Choose "Auto-generate a new certificate"
3. Download all 3 files and rename them as above
4. Attach a policy that allows: `iot:Connect`, `iot:Publish` on topic `autorx/telemetry`

## Custom file names (optional)

Override via .env:
```
IOT_CERT_FILE=my-device.cert.pem
IOT_KEY_FILE=my-device.private.key
IOT_CA_FILE=AmazonRootCA1.pem
```
