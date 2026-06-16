import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    if (!text) {
      return NextResponse.json({ error: 'Missing text parameter' }, { status: 400 });
    }

    const apiKey = process.env.FPT_AI_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'FPT_AI_KEY not configured on server' }, { status: 500 });
    }

    // Clean text: strip markdown tables (lines containing '|')
    let cleanText = text
      .split('\n')
      .filter((line: string) => !line.includes('|'))
      .join('\n');

    // Strip lists, markdown tags, extra spaces
    cleanText = cleanText
      .replace(/[*#_`~]/g, '')
      .replace(/^[-\s*+•]+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Limit text to a speech-friendly introduction/summary (first 2-3 sentences, max 280 chars)
    // This provides fast generation (under 1 second) and preserves API quota
    if (cleanText.length > 280) {
      const sub = cleanText.substring(0, 280);
      const lastPeriod = sub.lastIndexOf('.');
      const lastExclamation = sub.lastIndexOf('!');
      const lastQuestion = sub.lastIndexOf('?');
      const cutIndex = Math.max(lastPeriod, lastExclamation, lastQuestion);
      
      if (cutIndex > 100) {
        cleanText = cleanText.substring(0, cutIndex + 1);
      } else {
        cleanText = sub + '...';
      }
    }

    // Call FPT.AI TTS API v5
    const fptResponse = await fetch('https://api.fpt.ai/hmi/tts/v5', {
      method: 'POST',
      headers: {
        'api_key': apiKey,
        'voice': 'banmai',
        'speed': '0',
        'format': 'mp3',
      },
      body: cleanText,
    });

    if (!fptResponse.ok) {
      const errText = await fptResponse.text();
      console.error('FPT.AI error response:', errText);
      return NextResponse.json({ error: 'FPT.AI API error' }, { status: fptResponse.status });
    }

    const data = await fptResponse.json();
    
    // According to FPT.AI, successful response will contain the audio file URL in "message" or "async" key
    const asyncLink = data.async || data.message;
    if (!asyncLink || typeof asyncLink !== 'string') {
      return NextResponse.json({ error: 'FPT.AI did not return audio URL', raw: data }, { status: 500 });
    }

    // Poll the URL until it is available (status 200)
    // Increased max attempts from 15 to 30 to prevent timing out on slightly longer files
    let isReady = false;
    const maxAttempts = 30;
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const check = await fetch(asyncLink, { method: 'HEAD' });
        if (check.status === 200) {
          isReady = true;
          break;
        }
      } catch {
        // ignore fetch failures during polling
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    // Return the URL even if polling timed out, letting the client handle it
    return NextResponse.json({ url: asyncLink, ready: isReady });
  } catch (error: unknown) {
    console.error('Error in TTS route:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
