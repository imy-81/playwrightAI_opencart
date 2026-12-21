import { Locator, Page } from '@playwright/test';
import { ShoppingCartPage } from './ShoppingCartPage';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly productPrice: Locator;
    private readonly quantityField: Locator;
    private readonly addToCartButton: Locator;
    private readonly addedToCartMessage: Locator;
    private readonly shoppingCartLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.productPrice = page.getByRole('heading', { level: 2 });
        this.quantityField = page.getByRole('textbox', { name: 'Qty' });
        this.addToCartButton = page.getByRole('button', { name: 'Add to Cart' });
        this.addedToCartMessage = page.getByText('Success: You have added');
        this.shoppingCartLink = page.getByRole('navigation').first()
            .getByRole('link', { name: /Shopping Cart/ });
    }

    /**
     * Checks whether the expected product details are displayed.
     * @param productName - Product name to verify
     * @returns Promise<boolean> - true when the product heading is visible
     */
    async isProductDisplayed(productName: string): Promise<boolean> {
        return this.page.getByRole('heading', { name: productName, exact: true, level: 1 }).isVisible();
    }

    /**
     * Reads the displayed product price.
     * @returns Promise<string> - Product price text
     */
    async getProductPrice(): Promise<string> {
        return this.productPrice.innerText();
    }

    /**
     * Adds the selected quantity to the shopping cart.
     * @param quantity - Product quantity to add
     */
    async addToCart(quantity: string): Promise<void> {
        await this.quantityField.fill(quantity);
        await this.addToCartButton.click();
        await this.addedToCartMessage.waitFor({ state: 'visible' });
    }

    /**
     * Checks whether the product-added confirmation is visible.
     * @returns Promise<boolean> - true when the store confirms the addition
     */
    async isAddedToCartMessageVisible(): Promise<boolean> {
        return this.addedToCartMessage.isVisible();
    }

    /**
     * Opens the shopping cart.
     * @returns Promise<ShoppingCartPage> - Shopping cart page instance
     */
    async openShoppingCart(): Promise<ShoppingCartPage> {
        await this.shoppingCartLink.click();
        return new ShoppingCartPage(this.page);
    }
}
