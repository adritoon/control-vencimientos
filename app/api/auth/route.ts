import { NextResponse } from 'next/server';
import { getConfiguredPin, isAuthorizedRequest, PIN_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const pin = getConfiguredPin();
  const authenticated = await isAuthorizedRequest(request);
  return NextResponse.json({
    requiresPin: Boolean(pin),
    authenticated,
  });
}

export async function POST(request: Request) {
  const configuredPin = getConfiguredPin();
  if (!configuredPin) {
    return NextResponse.json({ success: true, requiresPin: false });
  }

  const body = await request.json().catch(() => ({}));
  const inputPin = String(body.pin || '').trim();

  if (inputPin !== configuredPin) {
    return NextResponse.json({ success: false, error: 'PIN incorrecto' }, { status: 401 });
  }

  const res = NextResponse.json({ success: true, requiresPin: true });
  res.cookies.set(PIN_COOKIE_NAME, configuredPin, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 días en el celular
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(PIN_COOKIE_NAME);
  return res;
}
