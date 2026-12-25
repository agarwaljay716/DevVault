import { PublicProfile } from '@/features/community/PublicProfile';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicProfile userId={id} />;
}
