import { Camera, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchPlacePhoto } from '../../utils/placePhotos';

interface PlaceThumbnailProps {
  title: string;
  address?: string;
  thumbnailUrl?: string;
  mapUrl?: string;
}

export function PlaceThumbnail({
  title,
  address,
  thumbnailUrl,
  mapUrl,
}: PlaceThumbnailProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(thumbnailUrl || null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    if (thumbnailUrl) {
      setResolvedUrl(thumbnailUrl);
      return;
    }

    const controller = new AbortController();
    const query = address && !address.includes('→') ? `${title} ${address}` : title;
    fetchPlacePhoto(query, controller.signal).then((url) => {
      if (!controller.signal.aborted) {
        setResolvedUrl(url);
      }
    });

    return () => controller.abort();
  }, [thumbnailUrl, title, address]);

  const showImage = Boolean(resolvedUrl && !imgFailed);

  const inner = (
    <>
      {showImage ? (
        <img
          src={resolvedUrl!}
          alt={`${title} 實景相片`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover/thumb:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400">
          <Camera className="h-5 w-5" />
          <span className="text-[10px] font-medium">暫無相片</span>
        </div>
      )}

      {mapUrl && (
        <span className="pointer-events-none absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded bg-slate-900/70 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-xs opacity-90 transition group-hover/thumb:bg-blue-600">
          Maps
          <ExternalLink className="h-2.5 w-2.5" />
        </span>
      )}
    </>
  );

  const boxClass =
    'group/thumb relative block min-h-[76px] w-[108px] shrink-0 self-stretch overflow-hidden rounded-xl border-2 border-[#3E3A39] bg-[#FFFCF6] transition hover:opacity-95';

  if (mapUrl) {
    return (
      <a
        href={mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        title={`在 Google Maps 查看「${title}」相片與資訊`}
        className={boxClass}
      >
        {inner}
      </a>
    );
  }

  return <div className={boxClass}>{inner}</div>;
}
