import { Bookmark, Check, Copy, Pause, Play } from 'lucide-react';
import { Button } from './Button';
import { cn } from './cn';

export interface AyahCardProps {
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  transliteration?: string;
  translation: string;
  translationLang?: 'id' | 'en';
  playing?: boolean;
  bookmarked?: boolean;
  copied?: boolean;
  onPlayToggle?: () => void;
  onBookmarkToggle?: () => void;
  onCopy?: () => void;
  className?: string;
}

export function AyahCard({
  surahName,
  surahNumber,
  ayahNumber,
  arabicText,
  transliteration,
  translation,
  translationLang = 'id',
  playing = false,
  bookmarked = false,
  copied = false,
  onPlayToggle,
  onBookmarkToggle,
  onCopy,
  className,
}: AyahCardProps) {
  const refLabel = `${surahNumber}:${ayahNumber}`;
  const isId = translationLang === 'id';

  return (
    <article
      id={`ayah-${surahNumber}-${ayahNumber}`}
      aria-label={`${surahName}, ${isId ? 'Ayat' : 'Ayah'} ${ayahNumber}`}
      aria-current={playing ? 'true' : undefined}
      className={cn(
        'rounded-lg border p-5 md:p-6 transition-colors duration-200',
        playing
          ? 'border-border border-l-[3px] border-l-accent bg-surface-container shadow-card'
          : 'border-border bg-surface',
        className,
      )}
    >
      {/* Header row: Ayah reference pill + action controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <span className="rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-bold text-accent mp-tabular">
            {refLabel}
          </span>
          <span className="text-sm font-medium text-text-muted">{surahName}</span>
          {playing && (
            <span className="rounded-pill bg-accent/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-accent">
              {isId ? 'Diputar' : 'Playing'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="icon"
            size="sm"
            onClick={onPlayToggle}
            aria-pressed={playing}
            aria-label={
              playing
                ? `${isId ? 'Jeda' : 'Pause'} ${surahName} ${refLabel}`
                : `${isId ? 'Putar' : 'Play'} ${surahName} ${refLabel}`
            }
            className={cn(playing && 'bg-accent/15 text-accent hover:bg-accent/20')}
          >
            {playing ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="icon"
            size="sm"
            onClick={onBookmarkToggle}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? `${isId ? 'Hapus marka' : 'Remove bookmark'} ${surahName} ${refLabel}`
                : `${isId ? 'Simpan marka' : 'Bookmark'} ${surahName} ${refLabel}`
            }
            className={cn(bookmarked && 'text-gold')}
          >
            <Bookmark
              className="h-4 w-4"
              fill={bookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="icon"
            size="sm"
            onClick={onCopy}
            aria-label={
              copied
                ? `${isId ? 'Tersalin' : 'Copied'} ${surahName} ${refLabel}`
                : `${isId ? 'Salin' : 'Copy'} ${surahName} ${refLabel}`
            }
            className={cn(copied && 'text-success')}
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Arabic RTL block */}
      <p dir="rtl" lang="ar" className="mp-arabic mb-5 text-text">
        {arabicText}
      </p>

      {/* Optional transliteration */}
      {transliteration && (
        <p
          dir="ltr"
          lang={translationLang}
          className="mb-2 text-sm italic leading-relaxed text-text-muted"
        >
          {transliteration}
        </p>
      )}

      {/* Translation */}
      <p dir="ltr" lang={translationLang} className="text-base leading-relaxed text-text">
        {translation}
      </p>
    </article>
  );
}
