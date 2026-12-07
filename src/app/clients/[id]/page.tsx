import { redirect } from 'next/navigation';

export default async function LegacyClientRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/audit/clients/${id}`);
}
