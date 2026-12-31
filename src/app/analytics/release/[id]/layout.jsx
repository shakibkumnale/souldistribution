export async function generateMetadata({ params }) {
  const { id } = await params;
  return {
    title: 'Release Analytics | Soul Distribution',
    description: 'Detailed stream analytics and track performance report on Soul Distribution.',
    alternates: {
      canonical: `https://souldistribution.in/analytics/release/${id}`,
    },
  };
}

export default function ReleaseAnalyticsLayout({ children }) {
  return children;
}
