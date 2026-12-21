# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api\fakestore-api.spec.ts >> FakeStore API Tests >> POST - Successful login returns a token @master @sanity @api
- Location: tests\api\fakestore-api.spec.ts:141:5

# Error details

```
Error: Valid login should return 201

expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 401
```

# Test source

```ts
  46  | 
  47  | type CartProduct = {
  48  |     productId: number;
  49  |     quantity: number;
  50  | };
  51  | 
  52  | type Cart = {
  53  |     id: number;
  54  |     userId: number;
  55  |     date: string;
  56  |     products: CartProduct[];
  57  |     __v: number;
  58  | };
  59  | 
  60  | const BASE_URL = process.env.API_BASE_URL || Routes.BASE_URL;
  61  | const PRODUCT_ID = Number(process.env.PRODUCT_ID || 1);
  62  | const USER_ID = Number(process.env.USER_ID || 1);
  63  | const CART_ID = Number(process.env.CART_ID || 1);
  64  | const LIMIT = Number(process.env.LIMIT || 3);
  65  | const START_DATE = process.env.START_DATE || '2019-12-10';
  66  | const END_DATE = process.env.END_DATE || '2020-10-10';
  67  | const USERNAME = process.env.USERNAME;
  68  | const PASSWORD = process.env.PASSWORD;
  69  | 
  70  | if (!USERNAME || !PASSWORD) {
  71  |     throw new Error('Set USERNAME and PASSWORD in .env to run FakeStore authentication tests.');
  72  | }
  73  | 
  74  | const ajv = new Ajv({ allErrors: true });
  75  | const productValidator = ajv.compile<Product>(
  76  |     DataProvider.readJson(resolve(__dirname, '../../api/schemas/product_api_schema.json')),
  77  | );
  78  | const userValidator = ajv.compile<User>(
  79  |     DataProvider.readJson(resolve(__dirname, '../../api/schemas/user_api_schema.json')),
  80  | );
  81  | const cartValidator = ajv.compile<Cart>(
  82  |     DataProvider.readJson(resolve(__dirname, '../../api/schemas/cart_api_schema.json')),
  83  | );
  84  | 
  85  | function apiUrl(route: string): string {
  86  |     return `${BASE_URL}${route}`;
  87  | }
  88  | 
  89  | function requireRecord(value: unknown, resource: string): Record<string, unknown> {
  90  |     if (typeof value !== 'object' || value === null || Array.isArray(value)) {
  91  |         throw new Error(`${resource} response must be a JSON object.`);
  92  |     }
  93  | 
  94  |     return value as Record<string, unknown>;
  95  | }
  96  | 
  97  | function requireId(value: unknown, resource: string): number {
  98  |     if (typeof value !== 'number' || !Number.isInteger(value)) {
  99  |         throw new Error(`${resource} response must contain an integer id.`);
  100 |     }
  101 | 
  102 |     return value;
  103 | }
  104 | 
  105 | function validateSchema<T>(
  106 |     body: unknown,
  107 |     validator: ValidateFunction<T>,
  108 |     resource: string,
  109 | ): T {
  110 |     if (!validator(body)) {
  111 |         throw new Error(`${resource} response failed schema validation: ${ajv.errorsText(validator.errors)}`);
  112 |     }
  113 | 
  114 |     return body;
  115 | }
  116 | 
  117 | function validateSchemaArray<T>(
  118 |     body: unknown,
  119 |     validator: ValidateFunction<T>,
  120 |     resource: string,
  121 | ): T[] {
  122 |     if (!Array.isArray(body)) {
  123 |         throw new Error(`${resource} response must be an array.`);
  124 |     }
  125 | 
  126 |     return body.map((item: unknown, index: number) =>
  127 |         validateSchema(item, validator, `${resource}[${index}]`));
  128 | }
  129 | 
  130 | function expectIdsSorted(ids: number[], direction: 'asc' | 'desc', resource: string): void {
  131 |     const sortedIds = [...ids].sort((left, right) =>
  132 |         direction === 'asc' ? left - right : right - left);
  133 |     expect(ids, `${resource} IDs should be sorted ${direction}`).toEqual(sortedIds);
  134 | }
  135 | 
  136 | test.describe('FakeStore API Tests', () => {
  137 |     // ---------------------------------------------------------
  138 |     // Authentication
  139 |     // ---------------------------------------------------------
  140 | 
  141 |     test('POST - Successful login returns a token @master @sanity @api', async ({ request }) => {
  142 |         const response = await request.post(apiUrl(Routes.AUTH_LOGIN), {
  143 |             data: { username: USERNAME, password: PASSWORD },
  144 |         });
  145 | 
> 146 |         expect(response.status(), 'Valid login should return 201').toBe(201);
      |                                                                    ^ Error: Valid login should return 201
  147 |         const body = requireRecord(await response.json(), 'Login');
  148 |         expect(typeof body.token, 'Response token should be a string').toBe('string');
  149 |         expect(body.token, 'Response token should not be empty').not.toBe('');
  150 |     });
  151 | 
  152 |     test('POST - Invalid login returns the expected error @master @regression @api', async ({ request }) => {
  153 |         const invalidLogin = RandomDataUtil.generateInvalidLoginPayload();
  154 |         const response = await request.post(apiUrl(Routes.AUTH_LOGIN), { data: invalidLogin });
  155 | 
  156 |         expect(response.status(), 'Invalid login should return 401').toBe(401);
  157 |         expect(await response.text()).toBe('username or password is incorrect');
  158 |     });
  159 | 
  160 |     // ---------------------------------------------------------
  161 |     // Products
  162 |     // ---------------------------------------------------------
  163 | 
  164 |     test('GET - All products @master @sanity @api', async ({ request }) => {
  165 |         const response = await request.get(apiUrl(Routes.GET_ALL_PRODUCTS));
  166 | 
  167 |         expect(response.status(), 'Product list should return 200').toBe(200);
  168 |         const products = validateSchemaArray<Product>(
  169 |             await response.json(),
  170 |             productValidator,
  171 |             'Products',
  172 |         );
  173 |         expect(products.length, 'At least one product should be returned').toBeGreaterThan(0);
  174 |     });
  175 | 
  176 |     test('GET - Product by ID @master @regression @api', async ({ request }) => {
  177 |         const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
  178 |         const response = await request.get(apiUrl(route));
  179 | 
  180 |         expect(response.status(), 'Product lookup should return 200').toBe(200);
  181 |         const product = validateSchema<Product>(await response.json(), productValidator, 'Product');
  182 |         expect(product.id).toBe(PRODUCT_ID);
  183 |     });
  184 | 
  185 |     test('GET - Products with limit @master @regression @api', async ({ request }) => {
  186 |         const route = Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
  187 |         const response = await request.get(apiUrl(route));
  188 | 
  189 |         expect(response.status(), 'Limited product list should return 200').toBe(200);
  190 |         const products = validateSchemaArray<Product>(
  191 |             await response.json(),
  192 |             productValidator,
  193 |             'Limited products',
  194 |         );
  195 |         expect(products).toHaveLength(LIMIT);
  196 |     });
  197 | 
  198 |     test('GET - Products sorted ascending @master @regression @api', async ({ request }) => {
  199 |         const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc');
  200 |         const response = await request.get(apiUrl(route));
  201 | 
  202 |         expect(response.status(), 'Ascending product sort should return 200').toBe(200);
  203 |         const products = validateSchemaArray<Product>(
  204 |             await response.json(),
  205 |             productValidator,
  206 |             'Ascending products',
  207 |         );
  208 |         expectIdsSorted(products.map((product) => product.id), 'asc', 'Product');
  209 |     });
  210 | 
  211 |     test('GET - Products sorted descending @master @regression @api', async ({ request }) => {
  212 |         const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc');
  213 |         const response = await request.get(apiUrl(route));
  214 | 
  215 |         expect(response.status(), 'Descending product sort should return 200').toBe(200);
  216 |         const products = validateSchemaArray<Product>(
  217 |             await response.json(),
  218 |             productValidator,
  219 |             'Descending products',
  220 |         );
  221 |         expectIdsSorted(products.map((product) => product.id), 'desc', 'Product');
  222 |     });
  223 | 
  224 |     test('GET - All product categories @master @regression @api', async ({ request }) => {
  225 |         const response = await request.get(apiUrl(Routes.GET_ALL_CATEGORIES));
  226 | 
  227 |         expect(response.status(), 'Category list should return 200').toBe(200);
  228 |         const body: unknown = await response.json();
  229 |         if (!Array.isArray(body)) {
  230 |             throw new Error('Category response must be an array.');
  231 |         }
  232 | 
  233 |         const categories: unknown[] = body;
  234 |         expect(categories.length, 'At least one category should be returned').toBeGreaterThan(0);
  235 |         expect(categories.every((category) => typeof category === 'string')).toBeTruthy();
  236 |     });
  237 | 
  238 |     test('GET - Products by category @master @regression @api', async ({ request }) => {
  239 |         const category = 'electronics';
  240 |         const route = Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', category);
  241 |         const response = await request.get(apiUrl(route));
  242 | 
  243 |         expect(response.status(), 'Category product list should return 200').toBe(200);
  244 |         const products = validateSchemaArray<Product>(
  245 |             await response.json(),
  246 |             productValidator,
```