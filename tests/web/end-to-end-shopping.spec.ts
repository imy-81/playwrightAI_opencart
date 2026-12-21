/**
 * Test Case: Complete OpenCart customer shopping journey
 *
 * Tags: @master @sanity @regression @web @end-to-end
 *
 * Steps:
 * 1) Register a new customer and verify account creation
 * 2) Log out, then log back in with the new credentials
 * 3) Search for MacBook, add one to the cart, and verify cart values
 */

import { test, expect } from '../../fixtures/pageFixtures';
import { RegistrationSuccessPage } from '../../pages/RegistrationSuccessPage';
import { ProductSearchPage } from '../../pages/ProductSearchPage';
import { ShoppingCartPage } from '../../pages/ShoppingCartPage';
import { RandomDataUtil } from '../../utils/DataGenerator';
import { Helper } from '../../utils/Helper';

test('Complete customer shopping journey @master @sanity @regression @web @end-to-end', async ({
    homePage,
}) => {
    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    customer.email = `qa-${Date.now()}-${customer.email}`;
    const product = Helper.getProductDetails();
    let registrationSuccessPage: RegistrationSuccessPage;
    let productSearchPage: ProductSearchPage;
    let shoppingCartPage: ShoppingCartPage;

    await test.step('1) Register a new customer', async () => {
        const registrationPage = await homePage.openRegistration();
        registrationSuccessPage = await registrationPage.register(customer);
        expect(await registrationSuccessPage.isRegistrationSuccessful()).toBeTruthy();
    });

    await test.step('2) Log out from the new account', async () => {
        const accountPage = await registrationSuccessPage.continueToAccount();
        expect(await accountPage.isDashboardVisible()).toBeTruthy();
        const logoutPage = await accountPage.logout();
        expect(await logoutPage.isLogoutSuccessful()).toBeTruthy();
        await logoutPage.continueToHome();
    });

    await test.step('3) Log in again with the new credentials', async () => {
        const loginPage = await homePage.openLogin();
        const accountPage = await loginPage.login(customer.email, customer.password);
        expect(await accountPage.isDashboardVisible()).toBeTruthy();
    });

    await test.step('4) Search for the known product', async () => {
        productSearchPage = await homePage.searchProduct(product.productName);
        expect(await productSearchPage.isProductDisplayed(product.productName)).toBeTruthy();
    });

    await test.step('5) Open product details and add it to the cart', async () => {
        const productPage = await productSearchPage.openProduct(product.productName);
        expect(await productPage.isProductDisplayed(product.productName)).toBeTruthy();
        expect(await productPage.getProductPrice()).toBe(product.totalPrice);
        await productPage.addToCart(product.productQuantity);
        expect(await productPage.isAddedToCartMessageVisible()).toBeTruthy();
        shoppingCartPage = await productPage.openShoppingCart();
    });

    await test.step('6) Verify cart product, quantity, and totals', async () => {
        expect(await shoppingCartPage.isProductDisplayed(product.productName)).toBeTruthy();
        expect(await shoppingCartPage.getProductQuantity(product.productName)).toBe(product.productQuantity);
        expect(await shoppingCartPage.getProductUnitPrice(product.productName)).toBe(product.totalPrice);
        expect(await shoppingCartPage.getProductLineTotal(product.productName)).toBe(product.totalPrice);
        expect(await shoppingCartPage.getCartTotal()).toBe(product.totalPrice);
    });

    console.log('✅ Completed customer shopping journey successfully.');
});
