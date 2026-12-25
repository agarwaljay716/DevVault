import { ShowcaseDetail } from '@/features/community/ShowcaseDetail';
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ShowcaseDetail slug={slug} />;
}
