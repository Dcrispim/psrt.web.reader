import { NOT_FOUND_IMAGE_SRC } from '../lib/notFoundImage';
import s from './TitleRow.module.css';

export interface TitleRowItem {
  sku: string;
  title: string;
  coverUrl: string;
  meta?: string;
}

type Props = {
  title: string;
  items: TitleRowItem[];
  onSelect: (item: TitleRowItem) => void;
};

export function TitleRow({ title, items, onSelect }: Props) {
  if (items.length === 0) return null;

  return (
    <section className={s.row}>
      <h2 className={s.rowTitle}>{title}</h2>
      <div className={s.track}>
        {items.map((item) => (
          <button
            key={item.sku}
            type="button"
            className={s.card}
            onClick={() => onSelect(item)}
          >
            <span className={s.cover}>
              <img
                src={item.coverUrl || NOT_FOUND_IMAGE_SRC}
                alt=""
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = NOT_FOUND_IMAGE_SRC;
                }}
              />
            </span>
            <span className={s.cardTitle}>{item.title}</span>
            {item.meta ? <span className={s.cardMeta}>{item.meta}</span> : null}
          </button>
        ))}
      </div>
    </section>
  );
}
