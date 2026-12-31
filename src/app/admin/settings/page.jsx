import AdminSettingsView from '@/components/admin/AdminSettingsView';

export const metadata = {
  title: 'Settings | Admin | Soul Distribution',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminSettings() {
  return <AdminSettingsView />;
}
