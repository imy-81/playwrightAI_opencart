import { Locator, Page } from '@playwright/test';
import { HomePage } from './HomePage';

export class LogoutPage {
    private readonly page: Page;

    // Locators
    private readonly confirmationHeading: Locator;
    private readonly continueButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.confirmationHeading = page.getByRole('heading', { name: 'Account Logout' });
        this.continueButton = page.getByRole('link', { name: 'Continue' });
    }

    /**
     * Checks whether the logout confirmation is displayed.
     * @returns Promise<boolean> - true when logout succeeded
     */
    async isLogoutSuccessful(): Promise<boolean> {
        return this.confirmationHeading.isVisible();
    }

    /**
     * Returns to the store homepage after logout.
     * @returns Promise<HomePage> - Homepage instance
     */
    async continueToHome(): Promise<HomePage> {
        await this.continueButton.click();
        return new HomePage(this.page);
    }
}
