import Image from 'next/image';

export default function InfiniteLogos({ dsps }) {
  const allDSPs = [...dsps, ...dsps];

  return (
    <div className="relative w-full overflow-hidden py-5 sm:py-6 mb-6 sm:mb-8 rounded-[18px] bg-[var(--cb-well)]">
      <div className="marquee-track flex items-center gap-3 sm:gap-5 px-4 sm:px-6">
        {allDSPs.map((dsp, index) => (
          <div
            key={`dsp-${index}`}
            className="flex-shrink-0 flex flex-col items-center justify-center p-3 sm:p-4 rounded-[16px] bg-[var(--cb-glass-2)] shadow-[inset_0_0_0_1px_var(--cb-line)] transition-transform duration-300 hover:scale-[1.02]"
            style={{
              width: 'min(120px, 30vw)',
              height: 'min(126px, 32vw)',
              maxWidth: '148px',
              maxHeight: '158px',
            }}
          >
            <div className="relative w-12 h-12 sm:w-16 sm:h-16 mb-2 rounded-xl overflow-hidden bg-white p-1.5 shadow-sm">
              <Image
                src={dsp.logo}
                alt={dsp.name}
                fill
                sizes="(max-width: 640px) 48px, 64px"
                className="object-contain p-1"
              />
            </div>
            <div className="w-full max-w-[95%] text-center">
              <span className="text-xs sm:text-sm font-semibold inline-block truncate max-w-full">
                {dsp.name}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
