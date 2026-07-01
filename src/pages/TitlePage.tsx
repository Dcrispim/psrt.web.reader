import { useEffect, useState } from 'react';
import type { ChapterMeta, TitleDetail } from '../api/mirrorContract';
import { getTitle } from '../api/mirrorClient';
import { withMirrorFallback } from '../api/mirrorFallback';
import { NOT_FOUND_IMAGE_SRC } from '../lib/notFoundImage';
import { navigateTo } from '../lib/hashRoute';
import { getCachedTitle, putCachedTitle } from '../services/titleCache';
import s from './TitlePage.module.css';

type Props = { sku: string };

function mergeChapters(base: ChapterMeta[], extra: ChapterMeta[]): ChapterMeta[] {
  const seen = new Set(base.map((c) => c.chapter));
  return [...base, ...extra.filter((c) => !seen.has(c.chapter))];
}

export function TitlePage({ sku }: Props) {
  const [detail, setDetail] = useState<TitleDetail | null>(null);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    setPage(1);
    setError(null);

    void (async () => {
      const cached = await getCachedTitle(sku, 1);
      if (cached && !cancelled) setDetail(cached);

      try {
        const fresh = await withMirrorFallback((baseUrl) => getTitle(baseUrl, sku, 1));
        await putCachedTitle(sku, 1, fresh);
        if (!cancelled) setDetail(fresh);
      } catch (e) {
        if (!cancelled && !cached) {
          setError(e instanceof Error ? e.message : 'Não foi possível carregar este título.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sku]);

  if (error) return <div className={s.root}><p className={s.status}>{error}</p></div>;
  if (!detail) return <div className={s.root}><p className={s.status}>Carregando…</p></div>;

  const hasMore = detail.chapters.items.length < detail.chapters.total;

  async function loadMore() {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const cached = await getCachedTitle(sku, nextPage);
      const more = cached ?? (await withMirrorFallback((baseUrl) => getTitle(baseUrl, sku, nextPage)));
      if (!cached) await putCachedTitle(sku, nextPage, more);
      setDetail((prev) =>
        prev
          ? { ...prev, chapters: { ...more.chapters, items: mergeChapters(prev.chapters.items, more.chapters.items) } }
          : prev,
      );
      setPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className={s.root}>
      <div className={s.header}>
        <div className={s.cover}>
          <img
            src={detail.cover_url || NOT_FOUND_IMAGE_SRC}
            alt=""
            onError={(e) => {
              e.currentTarget.src = NOT_FOUND_IMAGE_SRC;
            }}
          />
        </div>
        <div className={s.info}>
          <h1 className={s.titleText}>{detail.title}</h1>
          {detail.categories.length > 0 ? (
            <div className={s.categories}>
              {detail.categories.map((cat) => (
                <span key={cat} className={s.categoryChip}>{cat}</span>
              ))}
            </div>
          ) : null}
          {detail.description ? <p className={s.description}>{detail.description}</p> : null}
        </div>
      </div>

      <div>
        <p className={s.chaptersTitle}>{detail.chapters.total} capítulos</p>
        <div className={s.chaptersGrid}>
          {detail.chapters.items.map((chapter) => (
            <button
              key={chapter.chapter}
              type="button"
              className={s.chapterBtn}
              title={chapter.title}
              onClick={() => navigateTo({ name: 'reader-mirror', sku, chapter: chapter.chapter })}
            >
              {chapter.chapter}
            </button>
          ))}
        </div>
        {hasMore ? (
          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <button type="button" className={s.loadMore} onClick={() => void loadMore()} disabled={loadingMore}>
              {loadingMore ? 'Carregando…' : 'Carregar mais'}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}
