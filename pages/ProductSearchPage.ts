import { Locator, Page } from '@playwright/test';
import { ProductPage } from './ProductPage';

export class ProductSearchPage {
    private readonly page: Page;

    // Locators
    private readonly resultsHeading: Locator;

    constructor(page: Page) {
        this.page = page;
        this.resultsHeading = page.getByRole('heading', { name: 'Products meeting the search criteria' });
    }

    /**
     * Checks whether the search result contains the requested product.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the product result is visible
     */
    async isProductDisplayed(productName: string): Promise<boolean> {
        return await this.resultsHeading.isVisible()
            && await this.page.getByRole('heading', { name: productName, exact: true, level: 4 }).isVisible();
    }

    /**
     * Opens the matching product details.
     * @param productName - Product name to open
     * @returns Promise<ProductPage> - Product details page instance
     */
    async openProduct(productName: string): Promise<ProductPage> {
        await this.page.getByRole('heading', { name: productName, exact: true, level: 4 })
            .getByRole('link', { name: productName, exact: true })
            .click();
        await this.page.getByRole('heading', { name: productName, exact: true, level: 1 })
            .waitFor({ state: 'visible' });
        return new ProductPage(this.page);
    }
}
