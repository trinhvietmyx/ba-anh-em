export const usesDemoTransport = import.meta.env.MODE === 'demo';
export const menuUsesApi = !usesDemoTransport;
export const bookingUsesApi = !usesDemoTransport;

export const fetchFromSource: typeof fetch = async (input, init) => {
  if (usesDemoTransport) {
    const { staffPreviewFetch } = await import('../preview/staff-preview-fetch.ts');
    return staffPreviewFetch(input, init);
  }
  return fetch(input, init);
};
