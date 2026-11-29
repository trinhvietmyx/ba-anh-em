import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  advancedApi,
  advancedKeys,
  type PublicReview,
  type ReviewInput,
} from '../../api/advanced-api';
import { bookingApi } from '../../api/booking-api';
import { ApiServiceError } from '../../api/contracts';
import { Badge, Notice, Panel } from '../../shared/ui';
import {
  BookingFrame,
  BookingReadFeedback,
  normalizeBookingReference,
} from '../booking/booking-ui';
import './live-reviews.css';

export const reviewLabels = {
  pending: 'Chờ kiểm duyệt',
  published: 'Đã công bố',
  declined: 'Đã ẩn',
} as const;

const reviewDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
});

export function ReviewSummary({ review }: { review: PublicReview }) {
  return (
    <>
      <div className="row">
        <strong aria-label={review.rating + ' trên 5 sao'}>
          {review.rating}/5 sao
        </strong>
        <time dateTime={review.createdAt}>
          {reviewDate.format(new Date(review.createdAt))}
        </time>
      </div>
      {review.comment && <p>{review.comment}</p>}
    </>
  );
}

function GuestReviewEditor({ code }: { code: string }) {
  const client = useQueryClient();
  const key = advancedKeys.guestReview(code);
  const info = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      await bookingApi.session();
      const [booking, review] = await Promise.all([
        bookingApi.get(code, signal),
        advancedApi.myReview(code, signal),
      ]);
      return { booking, review };
    },
  });
  const submit = useMutation({
    mutationFn: async (body: ReviewInput) => {
      const { csrfToken } = await bookingApi.session();
      return advancedApi.submitReview(code, body, csrfToken);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
    onError: (error) => {
      if (error instanceof ApiServiceError && error.code === 'REVIEW_EXISTS') {
        return client.invalidateQueries({ queryKey: key });
      }
    },
  });

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submit.mutate({
      rating: Number(data.get('rating')),
      comment: String(data.get('comment') ?? '').trim(),
    });
  }

  if (info.isPending || info.isError)
    return (
      <BookingReadFeedback
        pending={info.isPending}
        title="Tải lượt đặt và đánh giá"
        error={info.error}
        retry={() => void info.refetch()}
      />
    );
  const review = info.data.review ?? submit.data;
  if (review)
    return (
      <section className="stack">
        <div className="row">
          <h3>Đánh giá của bạn</h3>
          <Badge tone={review.status === 'published' ? 'success' : 'warning'}>
            {reviewLabels[review.status]}
          </Badge>
        </div>
        <ReviewSummary review={review} />
        {review.decisionNote && <p>{review.decisionNote}</p>}
      </section>
    );
  if (info.data.booking.status !== 'completed')
    return (
      <Notice tone="warning">
        Bạn có thể gửi đánh giá sau khi lượt đặt hoàn thành.
      </Notice>
    );
  return (
    <form className="stack" onSubmit={save}>
      <label className="field">
        <span>Số sao</span>
        <select className="input" name="rating" defaultValue="" required>
          <option value="" disabled>
            Chọn số sao
          </option>
          {[5, 4, 3, 2, 1].map((value) => (
            <option value={value} key={value}>
              {value} sao
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Nhận xét</span>
        <textarea className="input" name="comment" maxLength={500} rows={4} />
      </label>
      <p>Đánh giá sẽ hiển thị dưới tên khách đã dùng bữa sau khi được duyệt.</p>
      {submit.error && <Notice tone="danger">{submit.error.message}</Notice>}
      <button className="button" disabled={submit.isPending}>
        {submit.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
      </button>
    </form>
  );
}

export function LiveReviews() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('id');
  const code = normalizeBookingReference(raw);
  const feed = useQuery({
    queryKey: advancedKeys.publicReviews,
    queryFn: ({ signal }) => advancedApi.publicReviews(signal),
  });
  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(
      new FormData(event.currentTarget).get('booking') ?? '',
    ).trim();
    setParams(id ? { id } : {});
  }
  return (
    <BookingFrame title="Đánh giá nhà hàng" compact>
      <Panel className="stack">
        <h2>Chia sẻ trải nghiệm</h2>
        <form className="review-lookup" onSubmit={lookup}>
          <label className="field">
            <span>Mã đặt bàn</span>
            <input
              className="input"
              name="booking"
              key={raw}
              defaultValue={raw ?? ''}
              placeholder="BAE-…"
              maxLength={64}
              required
            />
          </label>
          <button className="button secondary" type="submit">
            Xem lượt đặt
          </button>
        </form>
        {raw && !code && (
          <Notice tone="danger">Mã đặt bàn không hợp lệ.</Notice>
        )}
        {code && <GuestReviewEditor key={code} code={code} />}
      </Panel>
      <Panel className="stack review-feed">
        <h2>Đánh giá từ khách đã dùng bữa</h2>
        {feed.isPending || feed.isError ? (
          <BookingReadFeedback
            pending={feed.isPending}
            title="Tải đánh giá công khai"
            error={feed.error}
            retry={() => void feed.refetch()}
          />
        ) : feed.data.items.length === 0 ? (
          <p>Chưa có đánh giá đã công bố.</p>
        ) : (
          feed.data.items.map((review) => (
            <article key={review.id} className="stack">
              <ReviewSummary review={review} />
            </article>
          ))
        )}
      </Panel>
    </BookingFrame>
  );
}
