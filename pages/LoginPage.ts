import { Locator, Page } from '@playwright/test';
import { AccountPage } from './AccountPage';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly emailField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;
    private readonly loginWarning: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.emailField = page.getByRole('textbox', { name: 'E-Mail Address' });
        this.passwordField = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: 'Login' });
        this.loginWarning = page.getByText('Warning: No match for E-Mail Address and/or Password.', { exact: true });
    }

    /**
     * Logs in with customer credentials.
     * @param email - Customer email address
     * @param password - Customer password
     * @returns Promise<AccountPage> - Account dashboard page instance
     */
    async login(email: string, password: string): Promise<AccountPage> {
        await this.emailField.fill(email);
        await this.passwordField.fill(password);
        await this.loginButton.click();
        return new AccountPage(this.page);
    }

    /**
     * Checks whether the invalid-credentials warning is displayed.
     * @returns Promise<boolean> - true when login was rejected
     */
    async isLoginWarningVisible(): Promise<boolean> {
        return this.loginWarning.isVisible();
    }
}
