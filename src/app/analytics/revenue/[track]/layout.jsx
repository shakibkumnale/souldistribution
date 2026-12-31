export async function generateMetadata({ params }) {
  const { track } = await params;
  return {
    title: 'Track Revenue Analytics | Soul Distribution',
    description: 'Detailed revenue breakdown by store, country, and month on Soul Distribution.',
    alternates: {
      canonical: `https://souldistribution.in/analytics/revenue/${track}`,
    },
  };
}

export default function TrackRevenueAnalyticsLayout({ children }) {
  return children;
}
