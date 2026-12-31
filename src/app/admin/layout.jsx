import AdminShell from '@/components/layout/AdminShell';
import ReduxProvider from '@/components/ReduxProvider';
import { requireAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Dashboard | Soul Distribution',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default async function AdminLayout({ children }) {
  const admin = await requireAdminSession();

  return (
    <ReduxProvider>
      <AdminShell initialUsername={admin?.username || ''}>
        {children}
      </AdminShell>
    </ReduxProvider>
  );
}
