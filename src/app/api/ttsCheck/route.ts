import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ active: !!process.env.FPT_AI_KEY });
}
