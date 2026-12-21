import { Locator, Page } from '@playwright/test';
import { AccountPage } from './AccountPage';

export class RegistrationSuccessPage {
    private readonly page: Page;

    // Locators
    private readonly confirmationHeading: Locator;
    private readonly continueButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.confirmationHeading = page.getByRole('heading', { name: 'Your Account Has Been Created!' });
        this.continueButton = page.getByRole('link', { name: 'Continue' });
    }

    /**
     * Checks whether the registration confirmation is displayed.
     * @returns Promise<boolean> - true when registration succeeded
     */
    async isRegistrationSuccessful(): Promise<boolean> {
        return this.confirmationHeading.isVisible();
    }

    /**
     * Continues to the authenticated account dashboard.
     * @returns Promise<AccountPage> - Account dashboard page instance
     */
    async continueToAccount(): Promise<AccountPage> {
        await this.continueButton.click();
        return new AccountPage(this.page);
    }
}
