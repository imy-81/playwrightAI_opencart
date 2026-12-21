import { test, expect } from '@playwright/test';
import Ajv, { type ValidateFunction } from 'ajv';
import dotenv from 'dotenv';
import { resolve } from 'path';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { RandomDataUtil } from '../../utils/DataGenerator';

dotenv.config();

type Product = {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
    rating: {
        rate: number;
        count: number;
    };
};

type User = {
    id: number;
    email: string;
    username: string;
    password: string;
    name: {
        firstname: string;
        lastname: string;
    };
    address: {
        city: string;
        street: string;
        number: number;
        zipcode: string;
        geolocation: {
            lat: string;
            long: string;
        };
    };
    phone: string;
    __v: number;
};

type CartProduct = {
    productId: number;
    quantity: number;
};

type Cart = {
    id: number;
    userId: number;
    date: string;
    products: CartProduct[];
    __v: number;
};

const BASE_URL = process.env.API_BASE_URL || Routes.BASE_URL;
const PRODUCT_ID = Number(process.env.PRODUCT_ID || 1);
const USER_ID = Number(process.env.USER_ID || 1);
const CART_ID = Number(process.env.CART_ID || 1);
const LIMIT = Number(process.env.LIMIT || 3);
const START_DATE = process.env.START_DATE || '2019-12-10';
const END_DATE = process.env.END_DATE || '2020-10-10';

const ajv = new Ajv({ allErrors: true });
const productValidator = ajv.compile<Product>(
    DataProvider.readJson(resolve(__dirname, '../../api/schemas/product_api_schema.json')),
);
const userValidator = ajv.compile<User>(
    DataProvider.readJson(resolve(__dirname, '../../api/schemas/user_api_schema.json')),
);
const cartValidator = ajv.compile<Cart>(
    DataProvider.readJson(resolve(__dirname, '../../api/schemas/cart_api_schema.json')),
);

function apiUrl(route: string): string {
    return `${BASE_URL}${route}`;
}

function requireRecord(value: unknown, resource: string): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error(`${resource} response must be a JSON object.`);
    }

    return value as Record<string, unknown>;
}

function requireId(value: unknown, resource: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
        throw new Error(`${resource} response must contain an integer id.`);
    }

    return value;
}

function validateSchema<T>(
    body: unknown,
    validator: ValidateFunction<T>,
    resource: string,
): T {
    if (!validator(body)) {
        throw new Error(`${resource} response failed schema validation: ${ajv.errorsText(validator.errors)}`);
    }

    return body;
}

function validateSchemaArray<T>(
    body: unknown,
    validator: ValidateFunction<T>,
    resource: string,
): T[] {
    if (!Array.isArray(body)) {
        throw new Error(`${resource} response must be an array.`);
    }

    return body.map((item: unknown, index: number) =>
        validateSchema(item, validator, `${resource}[${index}]`));
}

function expectIdsSorted(ids: number[], direction: 'asc' | 'desc', resource: string): void {
    const sortedIds = [...ids].sort((left, right) =>
        direction === 'asc' ? left - right : right - left);
    expect(ids, `${resource} IDs should be sorted ${direction}`).toEqual(sortedIds);
}

test.describe('FakeStore API Tests', () => {
    // ---------------------------------------------------------
    // Authentication
    // ---------------------------------------------------------

    test('POST - Successful login returns a token @master @sanity @api', async ({ request }) => {
        const userRoute = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
        const userResponse = await request.get(apiUrl(userRoute));
        expect(userResponse.status(), 'Login test user lookup should return 200').toBe(200);
        const loginUser = validateSchema<User>(
            await userResponse.json(),
            userValidator,
            'Login test user',
        );
        const response = await request.post(apiUrl(Routes.AUTH_LOGIN), {
            data: { username: loginUser.username, password: loginUser.password },
        });

        expect(response.status(), 'Valid login should return 201').toBe(201);
        const body = requireRecord(await response.json(), 'Login');
        expect(typeof body.token, 'Response token should be a string').toBe('string');
        expect(body.token, 'Response token should not be empty').not.toBe('');
    });

    test('POST - Invalid login returns the expected error @master @regression @api', async ({ request }) => {
        const invalidLogin = RandomDataUtil.generateInvalidLoginPayload();
        const response = await request.post(apiUrl(Routes.AUTH_LOGIN), { data: invalidLogin });

        expect(response.status(), 'Invalid login should return 401').toBe(401);
        expect(await response.text()).toBe('username or password is incorrect');
    });

    // ---------------------------------------------------------
    // Products
    // ---------------------------------------------------------

    test('GET - All products @master @sanity @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_PRODUCTS));

        expect(response.status(), 'Product list should return 200').toBe(200);
        const products = validateSchemaArray<Product>(
            await response.json(),
            productValidator,
            'Products',
        );
        expect(products.length, 'At least one product should be returned').toBeGreaterThan(0);
    });

    test('GET - Product by ID @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Product lookup should return 200').toBe(200);
        const product = validateSchema<Product>(await response.json(), productValidator, 'Product');
        expect(product.id).toBe(PRODUCT_ID);
    });

    test('GET - Products with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Limited product list should return 200').toBe(200);
        const products = validateSchemaArray<Product>(
            await response.json(),
            productValidator,
            'Limited products',
        );
        expect(products).toHaveLength(LIMIT);
    });

    test('GET - Products sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Ascending product sort should return 200').toBe(200);
        const products = validateSchemaArray<Product>(
            await response.json(),
            productValidator,
            'Ascending products',
        );
        expectIdsSorted(products.map((product) => product.id), 'asc', 'Product');
    });

    test('GET - Products sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Descending product sort should return 200').toBe(200);
        const products = validateSchemaArray<Product>(
            await response.json(),
            productValidator,
            'Descending products',
        );
        expectIdsSorted(products.map((product) => product.id), 'desc', 'Product');
    });

    test('GET - All product categories @master @regression @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_CATEGORIES));

        expect(response.status(), 'Category list should return 200').toBe(200);
        const body: unknown = await response.json();
        if (!Array.isArray(body)) {
            throw new Error('Category response must be an array.');
        }

        const categories: unknown[] = body;
        expect(categories.length, 'At least one category should be returned').toBeGreaterThan(0);
        expect(categories.every((category) => typeof category === 'string')).toBeTruthy();
    });

    test('GET - Products by category @master @regression @api', async ({ request }) => {
        const category = 'electronics';
        const route = Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', category);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Category product list should return 200').toBe(200);
        const products = validateSchemaArray<Product>(
            await response.json(),
            productValidator,
            'Category products',
        );
        expect(products.length, 'Category should contain products').toBeGreaterThan(0);
        expect(products.every((product) => product.category === category)).toBeTruthy();
    });

    test('POST - Create product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateProductPayload();
        const response = await request.post(apiUrl(Routes.CREATE_PRODUCT), { data: payload });

        expect(response.status(), 'Product creation should return 201').toBe(201);
        const created = requireRecord(await response.json(), 'Created product');
        const createdId = requireId(created.id, 'Created product');
        expect(created.title).toBe(payload.title);
        expect(created.price).toBe(payload.price);
        expect(created.description).toBe(payload.description);
        expect(created.category).toBe(payload.category);
        expect(created.image).toBe(payload.image);

        const cleanupRoute = Routes.DELETE_PRODUCT.replace('{id}', String(createdId));
        const cleanupResponse = await request.delete(apiUrl(cleanupRoute));
        expect(cleanupResponse.status(), 'Created product cleanup should return 200').toBe(200);
    });

    test('PUT - Update product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUpdatedProductPayload();
        const route = Routes.UPDATE_PRODUCT.replace('{id}', String(PRODUCT_ID));
        const response = await request.put(apiUrl(route), { data: payload });

        expect(response.status(), 'Product update should return 200').toBe(200);
        const updated = requireRecord(await response.json(), 'Updated product');
        expect(requireId(updated.id, 'Updated product')).toBe(PRODUCT_ID);
        expect(updated.title).toBe(payload.title);
        expect(updated.price).toBe(payload.price);
        expect(updated.description).toBe(payload.description);
        expect(updated.category).toBe(payload.category);
        expect(updated.image).toBe(payload.image);
    });

    test('DELETE - Product by ID @master @regression @api', async ({ request }) => {
        const route = Routes.DELETE_PRODUCT.replace('{id}', String(PRODUCT_ID));
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'Product deletion should return 200').toBe(200);
        const deleted = requireRecord(await response.json(), 'Deleted product');
        expect(requireId(deleted.id, 'Deleted product')).toBe(PRODUCT_ID);
    });

    // ---------------------------------------------------------
    // Users
    // ---------------------------------------------------------

    test('GET - All users @master @regression @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_USERS));

        expect(response.status(), 'User list should return 200').toBe(200);
        const users = validateSchemaArray<User>(await response.json(), userValidator, 'Users');
        expect(users.length, 'At least one user should be returned').toBeGreaterThan(0);
    });

    test('GET - User by ID @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'User lookup should return 200').toBe(200);
        const user = validateSchema<User>(await response.json(), userValidator, 'User');
        expect(user.id).toBe(USER_ID);
    });

    test('GET - Users with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Limited user list should return 200').toBe(200);
        const users = validateSchemaArray<User>(
            await response.json(),
            userValidator,
            'Limited users',
        );
        expect(users).toHaveLength(LIMIT);
    });

    test('GET - Users sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_SORTED.replace('{order}', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Ascending user sort should return 200').toBe(200);
        const users = validateSchemaArray<User>(
            await response.json(),
            userValidator,
            'Ascending users',
        );
        expectIdsSorted(users.map((user) => user.id), 'asc', 'User');
    });

    test('GET - Users sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_SORTED.replace('{order}', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Descending user sort should return 200').toBe(200);
        const users = validateSchemaArray<User>(
            await response.json(),
            userValidator,
            'Descending users',
        );
        expectIdsSorted(users.map((user) => user.id), 'desc', 'User');
    });

    test('POST - Create user @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserPayload();
        const response = await request.post(apiUrl(Routes.CREATE_USER), { data: payload });

        expect(response.status(), 'User creation should return 201').toBe(201);
        const created = requireRecord(await response.json(), 'Created user');
        const createdId = requireId(created.id, 'Created user');

        const cleanupRoute = Routes.DELETE_USER.replace('{id}', String(createdId));
        const cleanupResponse = await request.delete(apiUrl(cleanupRoute));
        expect(cleanupResponse.status(), 'Created user cleanup should return 200').toBe(200);
    });

    test('PUT - Update user @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserUpdatePayload();
        const route = Routes.UPDATE_USER.replace('{id}', String(USER_ID));
        const response = await request.put(apiUrl(route), { data: payload });

        expect(response.status(), 'User update should return 200').toBe(200);
        const updated = requireRecord(await response.json(), 'Updated user');
        expect(updated.email).toBe(payload.email);
        expect(updated.username).toBe(payload.username);
        expect(updated.name).toEqual(payload.name);
        expect(updated.address).toEqual(payload.address);
        expect(updated.phone).toBe(payload.phone);
    });

    test('DELETE - User by ID @master @regression @api', async ({ request }) => {
        const route = Routes.DELETE_USER.replace('{id}', String(USER_ID));
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'User deletion should return 200').toBe(200);
        const deleted = requireRecord(await response.json(), 'Deleted user');
        expect(requireId(deleted.id, 'Deleted user')).toBe(USER_ID);
    });

    // ---------------------------------------------------------
    // Carts
    // ---------------------------------------------------------

    test('GET - All carts @master @regression @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_CARTS));

        expect(response.status(), 'Cart list should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(await response.json(), cartValidator, 'Carts');
        expect(carts.length, 'At least one cart should be returned').toBeGreaterThan(0);
    });

    test('GET - Cart by ID @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Cart lookup should return 200').toBe(200);
        const cart = validateSchema<Cart>(await response.json(), cartValidator, 'Cart');
        expect(cart.id).toBe(CART_ID);
    });

    test('GET - Carts by date range @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_BY_DATE_RANGE
            .replace('{startdate}', START_DATE)
            .replace('{enddate}', END_DATE);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Cart date filter should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(
            await response.json(),
            cartValidator,
            'Date-filtered carts',
        );
        expect(carts.length, 'Date range should return carts').toBeGreaterThan(0);

        const start = Date.parse(`${START_DATE}T00:00:00.000Z`);
        const end = Date.parse(`${END_DATE}T23:59:59.999Z`);
        for (const cart of carts) {
            const timestamp = Date.parse(cart.date);
            expect(timestamp).toBeGreaterThanOrEqual(start);
            expect(timestamp).toBeLessThanOrEqual(end);
        }
    });

    test('GET - Carts for a user @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USER_CART.replace('{userId}', String(USER_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'User cart lookup should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(await response.json(), cartValidator, 'User carts');
        expect(carts.length, 'User should have at least one cart').toBeGreaterThan(0);
        expect(carts.every((cart) => cart.userId === USER_ID)).toBeTruthy();
    });

    test('GET - Carts with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Limited cart list should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(
            await response.json(),
            cartValidator,
            'Limited carts',
        );
        expect(carts).toHaveLength(LIMIT);
    });

    test('GET - Carts sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_SORTED.replace('{order}', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Ascending cart sort should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(
            await response.json(),
            cartValidator,
            'Ascending carts',
        );
        expectIdsSorted(carts.map((cart) => cart.id), 'asc', 'Cart');
    });

    test('GET - Carts sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_SORTED.replace('{order}', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Descending cart sort should return 200').toBe(200);
        const carts = validateSchemaArray<Cart>(
            await response.json(),
            cartValidator,
            'Descending carts',
        );
        expectIdsSorted(carts.map((cart) => cart.id), 'desc', 'Cart');
    });

    test('POST - Create cart @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateCartPayload(USER_ID);
        const response = await request.post(apiUrl(Routes.CREATE_CART), { data: payload });

        expect(response.status(), 'Cart creation should return 201').toBe(201);
        const created = requireRecord(await response.json(), 'Created cart');
        const createdId = requireId(created.id, 'Created cart');
        expect(created.userId).toBe(payload.userId);
        expect(created.products).toEqual(payload.products);

        const cleanupRoute = Routes.DELETE_CART.replace('{id}', String(createdId));
        const cleanupResponse = await request.delete(apiUrl(cleanupRoute));
        expect(cleanupResponse.status(), 'Created cart cleanup should return 200').toBe(200);
    });

    test('PUT - Update cart quantity @master @regression @api', async ({ request }) => {
        const getRoute = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
        const getResponse = await request.get(apiUrl(getRoute));
        expect(getResponse.status(), 'Existing cart lookup should return 200').toBe(200);
        const existing = validateSchema<Cart>(await getResponse.json(), cartValidator, 'Existing cart');
        const payload = {
            userId: existing.userId,
            date: existing.date,
            products: existing.products.map((product, index) =>
                index === 0 ? { ...product, quantity: product.quantity + 1 } : product),
        };

        const route = Routes.UPDATE_CART.replace('{id}', String(CART_ID));
        const response = await request.put(apiUrl(route), { data: payload });

        expect(response.status(), 'Cart update should return 200').toBe(200);
        const updated = requireRecord(await response.json(), 'Updated cart');
        expect(requireId(updated.id, 'Updated cart')).toBe(CART_ID);
        expect(updated.products).toEqual(payload.products);
    });

    test('DELETE - Cart by ID @master @regression @api', async ({ request }) => {
        const route = Routes.DELETE_CART.replace('{id}', String(CART_ID));
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'Cart deletion should return 200').toBe(200);
        const deleted = requireRecord(await response.json(), 'Deleted cart');
        expect(requireId(deleted.id, 'Deleted cart')).toBe(CART_ID);
    });

    // ---------------------------------------------------------
    // JSON Schema Validation
    // ---------------------------------------------------------

    test('SCHEMA - Product response @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Product schema request should return 200').toBe(200);
        validateSchema<Product>(await response.json(), productValidator, 'Product');
    });

    test('SCHEMA - User response @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'User schema request should return 200').toBe(200);
        validateSchema<User>(await response.json(), userValidator, 'User');
    });

    test('SCHEMA - Cart response @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'Cart schema request should return 200').toBe(200);
        validateSchema<Cart>(await response.json(), cartValidator, 'Cart');
    });

    // ---------------------------------------------------------
    // CRUD Workflows
    // ---------------------------------------------------------

    test('WORKFLOW - Product create, update, delete @master @regression @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateProductPayload();
        const createResponse = await request.post(apiUrl(Routes.CREATE_PRODUCT), { data: createPayload });

        expect(createResponse.status(), 'Product workflow create should return 201').toBe(201);
        const created = requireRecord(await createResponse.json(), 'Workflow product');
        const createdId = requireId(created.id, 'Workflow product');
        expect(created.title).toBe(createPayload.title);

        const updatePayload = RandomDataUtil.generateUpdatedProductPayload();
        const updateRoute = Routes.UPDATE_PRODUCT.replace('{id}', String(createdId));
        const updateResponse = await request.put(apiUrl(updateRoute), { data: updatePayload });

        expect(updateResponse.status(), 'Product workflow update should return 200').toBe(200);
        const updated = requireRecord(await updateResponse.json(), 'Workflow updated product');
        expect(requireId(updated.id, 'Workflow updated product')).toBe(createdId);
        expect(updated.title).toBe(updatePayload.title);
        expect(updated.price).toBe(updatePayload.price);

        const deleteRoute = Routes.DELETE_PRODUCT.replace('{id}', String(createdId));
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'Product workflow delete should return 200').toBe(200);
    });

    test('WORKFLOW - User create, update, delete @master @regression @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateUserPayload();
        const createResponse = await request.post(apiUrl(Routes.CREATE_USER), { data: createPayload });

        expect(createResponse.status(), 'User workflow create should return 201').toBe(201);
        const created = requireRecord(await createResponse.json(), 'Workflow user');
        const createdId = requireId(created.id, 'Workflow user');

        const updatePayload = RandomDataUtil.generateUserUpdatePayload();
        const updateRoute = Routes.UPDATE_USER.replace('{id}', String(createdId));
        const updateResponse = await request.put(apiUrl(updateRoute), { data: updatePayload });

        expect(updateResponse.status(), 'User workflow update should return 200').toBe(200);
        const updated = requireRecord(await updateResponse.json(), 'Workflow updated user');
        expect(updated.username).toBe(updatePayload.username);
        expect(updated.email).toBe(updatePayload.email);
        expect(updated.name).toEqual(updatePayload.name);

        const deleteRoute = Routes.DELETE_USER.replace('{id}', String(createdId));
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'User workflow delete should return 200').toBe(200);
    });

    test('WORKFLOW - Cart create, update, delete @master @regression @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateCartPayload(USER_ID);
        const createResponse = await request.post(apiUrl(Routes.CREATE_CART), { data: createPayload });

        expect(createResponse.status(), 'Cart workflow create should return 201').toBe(201);
        const created = requireRecord(await createResponse.json(), 'Workflow cart');
        const createdId = requireId(created.id, 'Workflow cart');
        expect(created.userId).toBe(createPayload.userId);
        expect(created.products).toEqual(createPayload.products);

        const generatedUpdate = RandomDataUtil.generateUpdatedCartPayload(USER_ID);
        const updatePayload = {
            ...generatedUpdate,
            date: createPayload.date,
            products: createPayload.products.map((product) => ({
                ...product,
                quantity: product.quantity + 1,
            })),
        };
        const updateRoute = Routes.UPDATE_CART.replace('{id}', String(createdId));
        const updateResponse = await request.put(apiUrl(updateRoute), { data: updatePayload });

        expect(updateResponse.status(), 'Cart workflow update should return 200').toBe(200);
        const updated = requireRecord(await updateResponse.json(), 'Workflow updated cart');
        expect(requireId(updated.id, 'Workflow updated cart')).toBe(createdId);
        expect(updated.products).toEqual(updatePayload.products);

        const deleteRoute = Routes.DELETE_CART.replace('{id}', String(createdId));
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'Cart workflow delete should return 200').toBe(200);
    });
});
