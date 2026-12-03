import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Control Vencimientos Tienda',
  description: 'Control táctil por zonas y niveles de vencimientos con alertas de retiro.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Vencimientos',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#09090b',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased bg-zinc-950 text-zinc-100">{children}</body>
    </html>
  );
}
