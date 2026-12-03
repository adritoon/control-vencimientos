import { cookies } from 'next/headers';

export const PIN_COOKIE_NAME = 'cv_pin_session';

export function getConfiguredPin(): string {
  return (process.env.APP_PIN || '').trim();
}

export async function isAuthorizedRequest(request?: Request): Promise<boolean> {
  const configuredPin = getConfiguredPin();
  if (!configuredPin) return true; // Sin PIN configurado => acceso directo

  if (request) {
    const headerPin = request.headers.get('x-app-pin');
    if (headerPin === configuredPin) return true;
  }

  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(PIN_COOKIE_NAME)?.value;
    return session === configuredPin;
  } catch {
    return false;
  }
}
