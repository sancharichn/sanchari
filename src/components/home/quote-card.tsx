import { RatingMarks } from "@/components/members/rating-marks";
import type { FeedbackCardItem } from "@/components/members/feedback-card";
import { firstName } from "@/lib/format";
import s from "./home.module.css";

/** One member's words for the home page row: rating, quote, who and which trip. */
export function QuoteCard({ item }: { item: FeedbackCardItem }) {
  return (
    <figure className={s.quote}>
      <RatingMarks rating={item.rating} />
      <blockquote>{item.comment}</blockquote>
      <figcaption>
        <b>{item.writer ?? firstName(item.user.name)}</b>
        {item.trip ? <span> · {item.trip.title}</span> : null}
      </figcaption>
    </figure>
  );
}
