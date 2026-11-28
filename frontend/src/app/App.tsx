import { BrowserRouter } from 'react-router';
import { AppRoutes } from '../routes';
import { ExtensionsProvider } from '../features/extensions/extensions-context';
import { RestaurantProvider } from './restaurant-context';

export function App() {
  return (
    <BrowserRouter>
      <RestaurantProvider>
        <ExtensionsProvider>
          <AppRoutes />
        </ExtensionsProvider>
      </RestaurantProvider>
    </BrowserRouter>
  );
}
