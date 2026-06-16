import fs from 'fs';
import path from 'path';

// Parse .env.local manually
const envLocalPath = path.resolve('.env.local');
const envLocalContent = fs.readFileSync(envLocalPath, 'utf-8');
const keyLine = envLocalContent.split('\n').find(line => line.startsWith('GEMINI_API_KEY='));
const apiKey = keyLine ? keyLine.split('=')[1].trim().replace(/['"]/g, '') : '';

console.log('Testing with AQ. Key:', apiKey);

if (!apiKey) {
  console.error('No API Key found in .env.local');
  process.exit(1);
}

const payload = {
  contents: [
    {
      parts: [
        {
          text: 'Hello! Test request.'
        }
      ]
    }
  ]
};

async function testOption(name, url, headers) {
  console.log(`\n--- Testing: ${name} ---`);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (response.ok) {
      console.log('✅ Success! Response:', data.candidates[0].content.parts[0].text);
      return true;
    } else {
      console.error('❌ Error:', data.error?.message || JSON.stringify(data));
      return false;
    }
  } catch (err) {
    console.error('💥 Exception:', err.message);
    return false;
  }
}

// 1. Test Option 1: Header x-goog-api-key (No key in URL query parameter)
await testOption(
  'Header x-goog-api-key',
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
  { 'x-goog-api-key': apiKey }
);

// 2. Test Option 2: Authorization: Bearer (No key in URL query parameter)
await testOption(
  'Authorization: Bearer <key>',
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
  { 'Authorization': `Bearer ${apiKey}` }
);
