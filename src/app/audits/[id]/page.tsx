import { redirect } from 'next/navigation';

export default async function LegacyAuditRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/audit/audits/${id}`);
}
