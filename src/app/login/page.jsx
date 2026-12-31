import AdminLoginForm from '@/components/auth/AdminLoginForm';

export const metadata = {
  title: 'Admin Login | Soul Distribution',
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

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
