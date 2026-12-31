import UnauthorizedView from '@/components/auth/UnauthorizedView';

export const metadata = {
  title: 'Unauthorized | Soul Distribution',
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

export default function UnauthorizedPage() {
  return <UnauthorizedView />;
}
