import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  mode: 'test',
  appType: 'custom',
  server: { middlewareMode: true, ws: false },
});
after(() => vite.close());

const { readApiResponse } = await vite.ssrLoadModule('/src/api/http-client.ts');

test('FastAPI errors preserve detail, error code and trace ID', async () => {
  const response = Response.json(
    { detail: 'Khung giờ đã hết chỗ.' },
    {
      status: 409,
      headers: {
        'X-Error-Code': 'CAPACITY_UNAVAILABLE',
        'X-Trace-Id': 'test-trace',
      },
    },
  );
  await assert.rejects(readApiResponse(response), {
    status: 409,
    code: 'CAPACITY_UNAVAILABLE',
    traceId: 'test-trace',
    message: 'Khung giờ đã hết chỗ.',
  });
});

test('FastAPI validation paths match the booking form fields', async () => {
  const response = Response.json(
    {
      detail: [
        {
          loc: ['body', 'contact', 'phone'],
          msg: 'Số điện thoại không hợp lệ.',
        },
        {
          loc: ['body', 'items', 0, 'quantity'],
          msg: 'Số lượng phải lớn hơn 0.',
        },
      ],
    },
    { status: 422 },
  );
  await assert.rejects(readApiResponse(response), {
    status: 422,
    message: 'Số điện thoại không hợp lệ.',
    fields: {
      'contact.phone': ['Số điện thoại không hợp lệ.'],
      'items.0.quantity': ['Số lượng phải lớn hơn 0.'],
    },
  });
});

test('FastAPI model-level 422 errors preserve readable message', async () => {
  const response = Response.json(
    {
      detail: [
        {
          loc: ['body'],
          msg: 'Value error, Chọn ngày và giờ mới.',
          type: 'value_error',
        },
      ],
    },
    { status: 422 },
  );
  await assert.rejects(readApiResponse(response), {
    status: 422,
    message: 'Chọn ngày và giờ mới.',
    fields: undefined,
  });
});

test('FastAPI 503 payment unconfigured preserves code and message', async () => {
  const response = Response.json(
    { detail: 'Chưa cấu hình VietQR cho website.' },
    {
      status: 503,
      headers: { 'X-Error-Code': 'PAYMENT_UNCONFIGURED' },
    },
  );
  await assert.rejects(readApiResponse(response), {
    status: 503,
    code: 'PAYMENT_UNCONFIGURED',
    message: 'Chưa cấu hình VietQR cho website.',
  });
});

test('the production menu adapter reads the real API by default', async (t) => {
  const dish = {
    id: 'dish-1',
    name: 'Món từ API',
    category: 'Khai vị',
    description: 'Món mẫu để kiểm thử hợp đồng.',
    price: 95_000,
    image: null,
    published: true,
    available: true,
  };
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ items: [dish] }),
  );

  const { menuApi, menuUsesApi } = await vite.ssrLoadModule(
    '/src/api/menu-api.ts',
  );
  assert.equal(menuUsesApi, true);
  assert.deepEqual(await menuApi.listPublished(), [
    { ...dish, image: undefined },
  ]);
  assert.equal(fetch.mock.calls[0].arguments[0], '/api/v1/menu-items');
  assert.equal(fetch.mock.calls[0].arguments[1].credentials, 'same-origin');
});

test('the category adapter uses the menu catalog and writes with CSRF', async (t) => {
  const category = {
    id: 'category-1',
    name: 'Món mùa đông',
    slug: 'mon-mua-dong',
    sortOrder: 2,
    isActive: true,
  };
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, init) =>
    init.method === 'PATCH'
      ? Response.json({ ...category, ...JSON.parse(init.body) })
      : Response.json({ items: [category] }),
  );
  const { menuApi } = await vite.ssrLoadModule('/src/api/menu-api.ts');
  assert.deepEqual(await menuApi.listCategories(), [category]);
  const { id, ...fields } = category;
  const updated = await menuApi.saveCategory(
    { ...fields, isActive: false },
    'csrf-fixture',
    id,
  );
  assert.equal(updated.isActive, false);

  const [[listPath], [patchPath, patchOptions]] = fetch.mock.calls.map(
    (call) => call.arguments,
  );
  assert.equal(listPath, '/api/v1/ops/menu-categories');
  assert.equal(patchPath, '/api/v1/ops/menu-categories/category-1');
  assert.equal(patchOptions.method, 'PATCH');
  assert.equal(
    new Headers(patchOptions.headers).get('X-CSRF-Token'),
    'csrf-fixture',
  );
});

test('the production login request leaves role selection to the backend', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ location: '/van-hanh' }, { status: 201 }),
  );
  const { menuApi } = await vite.ssrLoadModule('/src/api/menu-api.ts');
  const input = {
    username: 'fixture',
    password: crypto.randomUUID(),
    returnTo: '/van-hanh',
  };
  assert.deepEqual(await menuApi.login({ ...input, role: 'admin' }), {
    location: '/van-hanh',
  });
  const [url, request] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/v1/ops/sessions');
  assert.equal(request.method, 'POST');
  assert.deepEqual(JSON.parse(request.body), input);
});

test('the local preview accepts any nonempty demo password', async (t) => {
  const session = new Map();
  const browser = {
    location: { origin: 'http://127.0.0.1:5173' },
    sessionStorage: {
      getItem: (key) => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, value),
    },
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    value: browser,
    configurable: true,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  });

  const { staffPreviewFetch } = await vite.ssrLoadModule(
    '/src/preview/staff-preview-fetch.ts',
  );
  const login = (password) =>
    staffPreviewFetch('/api/v1/ops/sessions', {
      method: 'POST',
      body: JSON.stringify({ username: 'demo', password, role: 'employee' }),
    });
  assert.equal((await login('')).status, 401);
  assert.equal((await login(crypto.randomUUID())).status, 200);
});
