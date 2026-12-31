import ReduxProvider from '@/components/ReduxProvider';

export const metadata = {
  title: 'Stream Analytics | Soul Distribution',
  description: 'Explore streaming analytics across Spotify and digital streaming platforms on Soul Distribution.',
  alternates: {
    canonical: 'https://souldistribution.in/analytics',
  },
};

export default function AnalyticsLayout({ children }) {
  return <ReduxProvider>{children}</ReduxProvider>;
}
