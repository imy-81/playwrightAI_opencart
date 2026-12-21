import { Locator, Page } from '@playwright/test';
import { RegistrationSuccessPage } from './RegistrationSuccessPage';

type CustomerRegistrationData = {
    firstName: string;
    lastName: string;
    email: string;
    telephone: string;
    password: string;
};

export class RegistrationPage {
    private readonly page: Page;

    // Locators
    private readonly firstNameField: Locator;
    private readonly lastNameField: Locator;
    private readonly emailField: Locator;
    private readonly telephoneField: Locator;
    private readonly passwordField: Locator;
    private readonly passwordConfirmField: Locator;
    private readonly privacyPolicyCheckbox: Locator;
    private readonly continueButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.firstNameField = page.getByPlaceholder('First Name');
        this.lastNameField = page.getByPlaceholder('Last Name');
        this.emailField = page.getByPlaceholder('E-Mail');
        this.telephoneField = page.getByPlaceholder('Telephone');
        this.passwordField = page.getByPlaceholder('Password', { exact: true });
        this.passwordConfirmField = page.getByPlaceholder('Password Confirm');
        this.privacyPolicyCheckbox = page.getByRole('checkbox');
        this.continueButton = page.getByRole('button', { name: 'Continue' });
    }

    /**
     * Submits the customer registration form.
     * @param customer - Customer details to register
     * @returns Promise<RegistrationSuccessPage> - Registration confirmation page
     */
    async register(customer: CustomerRegistrationData): Promise<RegistrationSuccessPage> {
        await this.firstNameField.fill(customer.firstName);
        await this.lastNameField.fill(customer.lastName);
        await this.emailField.fill(customer.email);
        await this.telephoneField.fill(customer.telephone);
        await this.passwordField.fill(customer.password);
        await this.passwordConfirmField.fill(customer.password);
        await this.privacyPolicyCheckbox.check();
        await this.continueButton.click();
        return new RegistrationSuccessPage(this.page);
    }
}
