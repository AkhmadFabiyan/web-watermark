export const OG_PATH: '/watermark-og';
export function withOg<T extends Record<string, any>>(metadata?: T): T;
export function readSite(html: string, origin: string): { name: string; desc: string; color: string; logo: string | null };
export function GET(request: Request): Promise<Response>;
