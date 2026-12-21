import { Locator, Page } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { RegistrationPage } from './RegistrationPage';
import { ProductSearchPage } from './ProductSearchPage';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly accountNavigation: Locator;
    private readonly searchField: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.accountNavigation = page.getByRole('navigation').first();
        this.searchField = page.getByRole('textbox', { name: 'Search' });
    }

    /**
     * Opens the registration page from the account menu.
     * @returns Promise<RegistrationPage> - Registration page instance
     */
    async openRegistration(): Promise<RegistrationPage> {
        await this.accountNavigation.getByRole('link', { name: /My Account/ }).click();
        await this.page.getByRole('link', { name: 'Register', exact: true }).click();
        return new RegistrationPage(this.page);
    }

    /**
     * Opens the login page from the account menu.
     * @returns Promise<LoginPage> - Login page instance
     */
    async openLogin(): Promise<LoginPage> {
        await this.accountNavigation.getByRole('link', { name: /My Account/ }).click();
        await this.page.getByRole('link', { name: 'Login', exact: true }).click();
        return new LoginPage(this.page);
    }

    /**
     * Searches the product catalog.
     * @param productName - Product name to search for
     * @returns Promise<ProductSearchPage> - Search results page instance
     */
    async searchProduct(productName: string): Promise<ProductSearchPage> {
        await this.searchField.fill(productName);
        await this.searchField.press('Enter');
        return new ProductSearchPage(this.page);
    }
}
