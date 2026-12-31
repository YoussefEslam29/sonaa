import type { MetadataRoute } from 'next';

// Lets the site be added to a phone's home screen, and on Android listed when text is shared.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'صُنّاع السعادة',
    short_name: 'صُنّاع السعادة',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    display: 'standalone',
    background_color: '#fbf6ec',
    theme_color: '#fbf6ec',
    icons: [192, 512].flatMap((size) => (['any', 'maskable'] as const).map((purpose) => ({
      src: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose,
    }))),
    share_target: { action: '/api/share', method: 'GET', params: { text: 'text' } },
  };
}
