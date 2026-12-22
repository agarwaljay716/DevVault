import { getCachedPublicResources } from '@/lib/public-content';

export async function GET() {
  return Response.json({ resources: await getCachedPublicResources() });
}
