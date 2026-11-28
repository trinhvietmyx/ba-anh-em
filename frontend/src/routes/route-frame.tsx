import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Empty, Loading } from '../shared/ui';

function RouteFailure() {
  const failure = useRef<HTMLElement>(null);
  useEffect(() => failure.current?.focus(), []);

  return (
    <section
      ref={failure}
      className="container public-page"
      aria-label="Lỗi tải trang"
      tabIndex={-1}
    >
      <Empty
        headingLevel={1}
        title="Chưa tải được trang"
        description="Kiểm tra kết nối rồi tải lại trang."
        action={
          <div className="row">
            <button
              type="button"
              className="button"
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </button>
            <Link className="button secondary" to="/">
              Về trang chủ
            </Link>
          </div>
        }
      />
    </section>
  );
}

type BoundaryProps = { locationKey: string; children: ReactNode };
type BoundaryState = { locationKey: string; failed: boolean };

class RouteErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state = { locationKey: this.props.locationKey, failed: false };

  static getDerivedStateFromProps(props: BoundaryProps, state: BoundaryState) {
    if (props.locationKey !== state.locationKey) {
      return { locationKey: props.locationKey, failed: false };
    }
    return null;
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <RouteFailure /> : this.props.children;
  }
}

export function RouteFrame({ children }: { children: ReactNode }) {
  const { key } = useLocation();

  return (
    <RouteErrorBoundary locationKey={key}>
      <Suspense
        fallback={
          <div className="container public-page">
            <Loading label="Đang tải trang…" />
          </div>
        }
      >
        {children}
      </Suspense>
    </RouteErrorBoundary>
  );
}
