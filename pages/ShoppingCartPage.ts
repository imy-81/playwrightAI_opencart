import { Locator, Page } from '@playwright/test';

export class ShoppingCartPage {
    private readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Checks whether the cart contains the requested product.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the product row is visible
     */
    async isProductDisplayed(productName: string): Promise<boolean> {
        return this.productRow(productName).isVisible();
    }

    /**
     * Reads the quantity in the product row.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Cart quantity
     */
    async getProductQuantity(productName: string): Promise<string> {
        return this.productRow(productName).getByRole('textbox').inputValue();
    }

    /**
     * Reads the unit price in the product row.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Product unit price
     */
    async getProductUnitPrice(productName: string): Promise<string> {
        return this.productRow(productName).getByRole('cell').nth(4).innerText();
    }

    /**
     * Reads the line total in the product row.
     * @param productName - Product row to inspect
     * @returns Promise<string> - Product line total
     */
    async getProductLineTotal(productName: string): Promise<string> {
        return this.productRow(productName).getByRole('cell').nth(5).innerText();
    }

    /**
     * Reads the cart grand total.
     * @returns Promise<string> - Cart total amount
     */
    async getCartTotal(): Promise<string> {
        return this.page.getByRole('table')
            .filter({ hasText: 'Sub-Total:' })
            .getByRole('row')
            .last()
            .getByRole('cell')
            .last()
            .innerText();
    }

    private productRow(productName: string): Locator {
        return this.page.getByRole('row').filter({ hasText: productName });
    }
}
