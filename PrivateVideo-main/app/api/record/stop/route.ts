import { NextResponse } from 'next/server';
export function POST() { return new NextResponse('Recording is disabled.', { status: 410 }); }
export function GET() { return new NextResponse('Recording is disabled.', { status: 410 }); }
