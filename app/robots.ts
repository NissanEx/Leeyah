import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  // Fallback ke domain asli kamu
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://leeyah.my.id';
  
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard/',
        '/profile/',
        '/settings/',
        '/verify-otp/',
        '/notebook/',
        '/auth/',
        '/api/',
        // Jika /jurnal/ adalah halaman privat, biarkan. 
        // Jika itu halaman detail publik, hapus baris di bawah ini.
        '/jurnal/', 
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}