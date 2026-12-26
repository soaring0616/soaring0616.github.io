import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Hymn, HymnRefFile } from '../types';
import { loadHymnRef, loadHymns } from '../lib/data';
import styles from './HymnRef.module.css';

/**
 * 《認識詩歌》等講義的重點摘要，一次看一課。
 * 資料來自 public/data/hymn_ref.json，詩歌標題從 hymns.json 對出來。
 * 選了哪一課放在網址（#/ref?l=lesson-3），所以可以直接把某一課的連結傳給別人。
 */
export default function HymnRef() {
  const [file, setFile] = useState<HymnRefFile | null>(null);
  const [titles, setTitles] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [params] = useSearchParams();
  const wanted = params.get('l');

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadHymnRef(), loadHymns()])
      .then(([f, hymns]: [HymnRefFile, Hymn[]]) => {
        if (cancelled) return;
        setTitles(new Map(hymns.map((h) => [h.id, h.title])));
        setFile(f);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 按頁尾的「下一課」時回到頁首，不然會停在新一課的最底下
  useEffect(() => {
    if (wanted) window.scrollTo(0, 0);
  }, [wanted]);

  if (error) return <p className={`${styles.status} ${styles.error}`}>載入失敗：{error}</p>;
  if (!file) return <p className={styles.status}>載入講義中…</p>;

  const all = file.groups.flatMap((g) => g.lessons);
  // 網址沒帶或打錯就看第一課
  const at = Math.max(0, all.findIndex((l) => l.id === wanted));
  const lesson = all[at];
  const prev = all[at - 1];
  const next = all[at + 1];

  // 把出處裡的《書名》換成連結，沒有網址的書照原樣顯示
  const linkBooks = (source: string) =>
    source.split(/(《[^》]+》)/).map((part, i) => {
      const url = part.startsWith('《') ? file.books?.[part.slice(1, -1)] : undefined;
      return url ? (
        <a key={i} href={url} target="_blank" rel="noreferrer">
          {part}
        </a>
      ) : (
        part
      );
    });

  const hymnChip = (id: string) => {
    const [pre, no] = id.split('-');
    const num = `${pre === 's' ? '補充本' : '大本'} ${no}`;
    const title = titles.get(id);
    // 還沒收進 hymns.json 的只顯示號碼
    return title ? (
      <Link key={id} className={styles.hymn} to={`/hymn/${id}`}>
        {num} {title}
      </Link>
    ) : (
      <span key={id} className={styles.hymn}>
        {num}
      </span>
    );
  };

  return (
    <div className={styles.page}>
      <Link className={styles.back} to="/">
        ← 回選詩歌
      </Link>
      <h2 className={styles.title}>詩歌參考講義</h2>

      {file.groups.map((g) => (
        <nav key={g.lessons[0].id} className={styles.group} aria-label={g.label ?? g.lessons[0].title}>
          {g.label && <span className={styles.groupLabel}>{g.label}</span>}
          {g.lessons.map((l) => (
            <Link
              key={l.id}
              className={`${styles.chip} ${l === lesson ? styles.active : ''}`}
              aria-current={l === lesson ? 'page' : undefined}
              to={`/ref?l=${l.id}`}
            >
              {l.label} {l.title}
            </Link>
          ))}
        </nav>
      ))}

      <h3 className={styles.lessonTitle}>
        {lesson.label}　{lesson.title}
      </h3>

      {lesson.sections.map((s) => (
        <section key={s.heading} className={styles.section}>
          <h4 className={styles.heading}>{s.heading}</h4>
          <ul className={styles.points}>
            {s.points.map((p) => (
              <li key={p.text}>
                {p.text}
                {p.hymns && <span className={styles.hymns}>{p.hymns.map(hymnChip)}</span>}
              </li>
            ))}
          </ul>
          {s.source && <p className={styles.source}>{linkBooks(s.source)}</p>}
        </section>
      ))}

      {lesson.tables?.map((t) => (
        <section key={t.title} className={styles.section}>
          <h4 className={styles.heading}>{t.title}
            {t.url && (
              <a className={styles.more} href={t.url} target="_blank" rel="noreferrer">
                hymnal.net 分類目錄 →
              </a>
            )}
          </h4>
          <ol className={styles.ranges}>
            {t.rows.map((r) => (
              <li key={r.name}>
                <span>{r.name}</span>
                <span className={styles.range}>{r.range}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <div className={styles.pager}>
        {prev && <Link to={`/ref?l=${prev.id}`}>← {prev.label} {prev.title}</Link>}
        {next && (
          <Link className={styles.next} to={`/ref?l=${next.id}`}>
            {next.label} {next.title} →
          </Link>
        )}
      </div>
    </div>
  );
}
