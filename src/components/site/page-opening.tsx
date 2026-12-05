import s from "./page-opening.module.css";

/**
 * The top of every page in the new look: a members' photo across the width, fading into the page,
 * with the page's title and its own intro text on it. The page's content follows on a glass panel.
 */
export function PageOpening({
  title,
  kicker,
  photo,
  children,
  titleId,
}: {
  title: React.ReactNode;
  kicker?: React.ReactNode;
  /** A photo number from public/calendar/photos (members' trip photos). */
  photo: number;
  children?: React.ReactNode;
  titleId?: string;
}) {
  const src = `/calendar/photos/${String(photo).padStart(2, "0")}.jpg`;
  return (
    <header className={s.opening}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local 1200px photograph */}
      <img src={src} alt="" fetchPriority="high" className={s.photo} />
      <div className={`container ${s.copy}`}>
        {kicker ? <p className={s.kicker}>{kicker}</p> : null}
        <h1 id={titleId} className="stretch-wide">
          {title}
        </h1>
        {children ? <div className={s.intro}>{children}</div> : null}
      </div>
    </header>
  );
}
