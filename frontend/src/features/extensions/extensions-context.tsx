import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { MOCK_EVENTS, MOCK_REVIEWS } from '../../mocks/extension-fixtures';
import type {
  ChangeRequest,
  EventRequestData,
  Review,
} from '../../shared/extensions';

type ExtensionState = {
  changes: ChangeRequest[];
  setChanges: Dispatch<SetStateAction<ChangeRequest[]>>;
  events: EventRequestData[];
  setEvents: Dispatch<SetStateAction<EventRequestData[]>>;
  eventReceiptId: string;
  setEventReceiptId: Dispatch<SetStateAction<string>>;
  reviews: Review[];
  setReviews: Dispatch<SetStateAction<Review[]>>;
};

const ExtensionsContext = createContext<ExtensionState | null>(null);

export function ExtensionsProvider({ children }: { children: ReactNode }) {
  const [changes, setChanges] = useState<ChangeRequest[]>([]);
  const [eventReceiptId, setEventReceiptId] = useState('');
  const [events, setEvents] = useState<EventRequestData[]>(MOCK_EVENTS);
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);

  return (
    <ExtensionsContext.Provider
      value={{
        changes,
        setChanges,
        events,
        setEvents,
        eventReceiptId,
        setEventReceiptId,
        reviews,
        setReviews,
      }}
    >
      {children}
    </ExtensionsContext.Provider>
  );
}

export function useExtensions() {
  const state = useContext(ExtensionsContext);
  if (!state) throw new Error('ExtensionsProvider is required');
  return state;
}
