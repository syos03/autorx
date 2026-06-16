import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

// Parse .env.local manually
const envLocalPath = path.resolve('.env.local');
const envLocalContent = fs.readFileSync(envLocalPath, 'utf-8');
const keyLine = envLocalContent.split('\n').find(line => line.startsWith('GEMINI_API_KEY='));
const apiKey = keyLine ? keyLine.split('=')[1].trim().replace(/['"]/g, '') : '';

console.log('Detected API Key:', apiKey);

if (!apiKey) {
  console.error('No API Key found in .env.local');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

try {
  console.log('Sending request to Gemini API (gemini-1.5-flash-latest)...');
  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash-latest',
    contents: 'Hello, this is a connection test.',
  });
  console.log('Success! Response:', response.text);
} catch (error) {
  console.error('Error occurred:', error);
}
