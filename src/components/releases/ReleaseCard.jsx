import Image from 'next/image';
import Link from 'next/link';
import { formatDate, cn } from '@/lib/utils';

export default function ReleaseCard({ release, className }) {
  return (
    <Link
      href={`/releases/${release.slug}`}
      prefetch={false}
      className={cn(
        'group block cb-pane p-2.5 transition-transform duration-300 hover:-translate-y-1',
        className
      )}
    >
      <div className="relative overflow-hidden rounded-[16px] bg-[var(--cb-well)] aspect-square">
        <Image
          src={release.coverImage || '/images/placeholder-cover.jpg'}
          alt={release.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="pt-3 px-1 pb-1 space-y-1">
        <h3 className="font-semibold truncate">{release.title}</h3>
        <p className="text-sm cb-muted truncate">{release.artistName}</p>
        <p className="text-xs cb-faint">{formatDate(release.releaseDate)}</p>
      </div>
    </Link>
  );
}
