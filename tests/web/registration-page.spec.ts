/**
 * Test Case: Customer registration
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open registration
 * 2) Submit unique customer details
 * 3) Verify account creation
 */

import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/DataGenerator';

test('Registration page creates a customer account @master @sanity @regression @web', async ({
    homePage,
}) => {
    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    customer.email = `qa-${Date.now()}-${customer.email}`;

    await test.step('1) Register a unique customer', async () => {
        const registrationPage = await homePage.openRegistration();
        const registrationSuccessPage = await registrationPage.register(customer);
        expect(await registrationSuccessPage.isRegistrationSuccessful()).toBeTruthy();
    });

    console.log('✅ Registration page test completed successfully.');
});
