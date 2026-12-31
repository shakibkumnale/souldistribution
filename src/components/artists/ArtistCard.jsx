import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import ProfileIcon from '@/components/profile-icon';

export default function ArtistCard({ artist, className }) {
  const hasImage = artist.image && artist.image !== '/images/placeholder-artist.jpg';

  return (
    <Link
      href={`/artists/${artist.slug}`}
      prefetch={false}
      className={cn(
        'group block cb-pane p-2.5 transition-transform duration-300 hover:-translate-y-1',
        className
      )}
    >
      <div className="relative overflow-hidden rounded-[16px] bg-[var(--cb-well)] aspect-square">
        {hasImage ? (
          <Image
            src={artist.image}
            alt={artist.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <ProfileIcon size={120} className="opacity-90" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <div className="absolute bottom-0 left-0 w-full p-3.5 text-white">
          <div className="flex items-center gap-1.5">
            <h3 className="text-lg font-bold truncate">{artist.name}</h3>
            {artist.isVerified ? (
              <CheckCircle className="w-4 h-4 text-[#8fe3c4] flex-none" aria-hidden="true" />
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
