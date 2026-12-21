/**
 * Test Case: Account dashboard
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Log in with the configured customer account
 * 2) Verify the account dashboard
 */

import { test, expect } from '../../fixtures/pageFixtures';
import { AccountPage } from '../../pages/AccountPage';
import { Helper } from '../../utils/Helper';

test('Account dashboard @master @sanity @regression @web', async ({ homePage }) => {
    const { email, password } = Helper.getLoginDetails();
    let accountPage: AccountPage;

    await test.step('1) Log in with the customer account', async () => {
        const loginPage = await homePage.openLogin();
        accountPage = await loginPage.login(email, password);
        expect(await accountPage.isDashboardVisible()).toBeTruthy();
    });

    console.log('✅ Account dashboard test completed successfully.');
});
