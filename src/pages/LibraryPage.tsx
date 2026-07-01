import { useEffect, useState } from 'react';
import type { Section } from '../api/mirrorContract';
import { TitleRow, type TitleRowItem } from '../components/TitleRow';
import { navigateTo } from '../lib/hashRoute';
import { listRecentProgress, type ReadingProgress } from '../services/progressStore';
import s from './LibraryPage.module.css';

type Props = {
  sections: Section[];
  refreshing: boolean;
};

function progressToItem(entry: ReadingProgress): TitleRowItem {
  return {
    sku: entry.sku,
    title: entry.title,
    coverUrl: entry.coverUrl,
    meta: `Cap. ${entry.chapter}`,
  };
}

export function LibraryPage({ sections, refreshing }: Props) {
  const [progress, setProgress] = useState<ReadingProgress[]>([]);

  useEffect(() => {
    void listRecentProgress().then(setProgress);
  }, []);

  return (
    <div className={s.root}>
      {refreshing ? <span className={s.refreshing}>Atualizando…</span> : null}

      {progress.length > 0 ? (
        <TitleRow
          title="Continuar Lendo"
          items={progress.map(progressToItem)}
          onSelect={(item) => {
            const entry = progress.find((p) => p.sku === item.sku);
            if (entry) navigateTo({ name: 'reader-mirror', sku: entry.sku, chapter: entry.chapter });
          }}
        />
      ) : null}

      {sections.map((section) => (
        <TitleRow
          key={section.id}
          title={section.title}
          items={section.items.map((item) => ({
            sku: item.sku,
            title: item.title,
            coverUrl: item.cover_url,
          }))}
          onSelect={(item) => navigateTo({ name: 'title', sku: item.sku })}
        />
      ))}
    </div>
  );
}
