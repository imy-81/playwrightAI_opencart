import { Locator, Page } from '@playwright/test';
import { LogoutPage } from './LogoutPage';

export class AccountPage {
    private readonly page: Page;

    // Locators
    private readonly accountHeading: Locator;
    private readonly editAccountLink: Locator;
    private readonly logoutLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.accountHeading = page.getByRole('heading', { name: 'My Account', exact: true, level: 2 });
        this.editAccountLink = page.getByRole('link', { name: 'Edit your account information' });
        this.logoutLink = page.getByRole('link', { name: 'Logout', exact: true });
    }

    /**
     * Checks whether the account dashboard is displayed.
     * @returns Promise<boolean> - true when the authenticated dashboard is visible
     */
    async isDashboardVisible(): Promise<boolean> {
        return await this.accountHeading.isVisible() && await this.editAccountLink.isVisible();
    }

    /**
     * Logs the customer out.
     * @returns Promise<LogoutPage> - Logout confirmation page instance
     */
    async logout(): Promise<LogoutPage> {
        await this.logoutLink.click();
        return new LogoutPage(this.page);
    }
}
