import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Control Vencimientos Tienda',
    short_name: 'Vencimientos',
    description: 'Control táctil por zonas y niveles de vencimientos según Tiempo de Vida Útil.',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#09090b',
    orientation: 'portrait',
  };
}
