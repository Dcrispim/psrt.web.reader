import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { navigateTo } from '../lib/hashRoute';
import { listLocalFiles, saveLocalFile, type LocalFile } from '../services/localFilesStore';
import s from './LoaderPage.module.css';

export function LoaderPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [recent, setRecent] = useState<LocalFile[]>([]);

  useEffect(() => {
    void listLocalFiles().then(setRecent);
  }, []);

  const onPick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const saved = await saveLocalFile(file.name, text);
    navigateTo({ name: 'reader-local', id: saved.id });
  }, []);

  return (
    <div className={s.root}>
      <input
        ref={inputRef}
        type="file"
        accept=".psrt,application/json,text/plain"
        onChange={onFileChange}
        className={s.hiddenInput}
      />

      <span className={s.title}>PSRT Reader</span>
      <button type="button" className={s.bigLoad} onClick={onPick}>
        <span className={s.bigLoadIcon}>
          <Icon name="upload" size={26} />
        </span>
        <span className={s.bigLoadLabel}>Carregar arquivo</span>
        <span className={s.bigLoadHint}>Selecione um .psrt do seu computador</span>
      </button>

      {recent.length > 0 ? (
        <div className={s.recent}>
          <p className={s.recentTitle}>Arquivos locais recentes</p>
          {recent.map((file) => (
            <button
              key={file.id}
              type="button"
              className={s.recentCard}
              onClick={() => navigateTo({ name: 'reader-local', id: file.id })}
            >
              <p className={s.recentName}>{file.name}</p>
              <p className={s.recentMeta}>{new Date(file.savedAt).toLocaleString()}</p>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
