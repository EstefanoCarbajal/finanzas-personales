import { requireUser } from '@/server/auth';
import Dashboard from '@/components/dashboard';
export default async function DemoPage() {
  await requireUser();
  return <Dashboard />;
}
