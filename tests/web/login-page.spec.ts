/**
 * Test Case: Data-driven customer login
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Load credentials and expected outcomes from JSON
 * 2) Submit each login scenario
 * 3) Verify the dashboard or login warning
 */

import { resolve } from 'path';
import { test, expect } from '../../fixtures/pageFixtures';
import { AccountPage } from '../../pages/AccountPage';
import { LoginPage } from '../../pages/LoginPage';
import { DataProvider } from '../../utils/DataReader';

type LoginTestCase = {
    testName: string;
    email: string;
    password: string;
    expected: 'success' | 'failure';
};

const loginTestCases = DataProvider.readJson(
    resolve(__dirname, '../../testdata/opencart_logindata.json'),
) as LoginTestCase[];

test.describe('OpenCart login data-driven tests', () => {
    loginTestCases.forEach((testCase, index) => {
        test(`${testCase.testName} - row ${index + 1} @master @regression @web @datadriven`, async ({
            homePage,
        }) => {
            let loginPage: LoginPage;
            let accountPage: AccountPage;

            await test.step('1) Submit the login data', async () => {
                loginPage = await homePage.openLogin();
                accountPage = await loginPage.login(testCase.email.trim(), testCase.password.trim());
            });

            await test.step('2) Verify the expected login result', async () => {
                if (testCase.expected === 'success') {
                    expect(await accountPage.isDashboardVisible()).toBeTruthy();
                } else {
                    expect(await loginPage.isLoginWarningVisible()).toBeTruthy();
                    expect(await accountPage.isDashboardVisible()).toBeFalsy();
                }
            });
        });
    });
});
