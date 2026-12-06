import { useEffect, useMemo, useState } from 'react';
import { PosterCard } from '../components/PosterCard';
import { Chip } from '../components/Chip';
import { detailHash, navigate } from '../router';
import { readFavorites, readRecent } from '../store';
import type { VodItem } from '../types';

/** 收藏 / 历史：数据都在 localStorage 里，App 的那两页在这里对应成同一套海报网格。 */
export function Library({ kind }: { kind: 'favorites' | 'history' }): JSX.Element {
  const [items, setItems] = useState<VodItem[]>([]);

  useEffect(() => {
    if (kind === 'favorites') {
      setItems(
        readFavorites().map((favorite) => ({
          id: favorite.id,
          sid: favorite.id.split(':')[0] ?? '',
          vid: favorite.id.split(':')[1] ?? '',
          name: favorite.name,
          pic: favorite.pic,
          remarks: favorite.remarks,
          year: '',
          area: '',
          typeName: favorite.typeName,
          src: '',
        })),
      );
      return;
    }
    setItems(
      readRecent().map((record) => ({
        id: record.id,
        sid: record.id.split(':')[0] ?? '',
        vid: record.id.split(':')[1] ?? '',
        name: record.name,
        pic: record.pic,
        remarks: '',
        year: '',
        area: '',
        typeName: '',
        src: record.src,
      })),
    );
  }, [kind]);

  /** 历史要显示「上次看到 第N集」，按 id 查回来。 */
  const progressOf = useMemo(() => {
    const map = new Map<string, string>();
    if (kind === 'history') {
      for (const record of readRecent()) {
        map.set(record.id, record.epName ? '上次看到 ' + record.epName : '');
      }
    }
    return map;
  }, [kind]);

  const title = kind === 'favorites' ? '收藏' : '历史';
  const empty = kind === 'favorites' ? '还没有收藏的片子' : '看过的片子会出现在这里';

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="brand">{title}</h1>
        <Chip label="返回首页" radius={20} onClick={() => navigate('#/')} />
      </header>
      {items.length === 0 ? (
        <p className="empty-hint">{empty}</p>
      ) : (
        <div className="poster-grid">
          {items.map((item) => (
            <PosterCard
              key={item.id}
              item={item}
              progressLabel={progressOf.get(item.id) || undefined}
              onClick={() => navigate(detailHash(item.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
