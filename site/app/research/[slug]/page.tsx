import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WorkPage from '@/components/work/WorkPage';
import { papers, slugOf } from '@/content/works';
import { og } from '@/lib/meta';

export const dynamicParams = false;
export const generateStaticParams = () => papers.map(w => ({ slug: slugOf(w) }));
const find = async (params: Promise<{ slug: string }>) => {
  const { slug } = await params;
  return papers.find(w => slugOf(w) === slug);
};

export async function generateMetadata({ params }: PageProps<'/research/[slug]'>): Promise<Metadata> {
  const w = await find(params);
  return w ? { title: w.name, description: w.what, openGraph: og(w.name, w.what) } : {};
}

export default async function Page({ params }: PageProps<'/research/[slug]'>) {
  const w = await find(params);
  if (!w) notFound();
  return <WorkPage w={w} />;
}
