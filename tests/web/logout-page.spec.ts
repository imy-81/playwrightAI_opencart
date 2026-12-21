/**
 * Test Case: Customer logout
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Log in with valid customer credentials
 * 2) Log out
 * 3) Verify the logout confirmation page
 */

import { test, expect } from '../../fixtures/pageFixtures';
import { Helper } from '../../utils/Helper';

test('Logout page confirms customer logout @master @sanity @regression @web', async ({
    homePage,
}) => {
    const { email, password } = Helper.getLoginDetails();

    await test.step('1) Log in and log out', async () => {
        const loginPage = await homePage.openLogin();
        const accountPage = await loginPage.login(email, password);
        expect(await accountPage.isDashboardVisible()).toBeTruthy();
        const logoutPage = await accountPage.logout();
        expect(await logoutPage.isLogoutSuccessful()).toBeTruthy();
    });

    console.log('✅ Logout page test completed successfully.');
});
