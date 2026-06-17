import { expect } from "@playwright/test";
import { qase } from "playwright-qase-reporter";
import { test, type Page } from "@playwright/test";

import { loginByUi } from "./utility/login";

async function goToRegisterFromPatients(page: Page) {
  await page.getByRole("button", { name: "Beneficiarios" }).click();
  await expect(page).toHaveURL(/\/beneficiarios$/);
  await page.getByRole("button", { name: "Registrar Beneficiario" }).click();
  await expect(page).toHaveURL(/\/beneficiarios\/registrar$/);
}

test.describe("Registro de beneficiario", () => {
  test("AEBNL-30 — CURP inválida bloquea avanzar", async ({ page }) => {
    qase.id(30);
    qase.title("CURP inválida bloquea avanzar");
    qase.suite("Beneficiarios / Registro");

    await loginByUi(page);
    await goToRegisterFromPatients(page);
  
    // Fill form
    await page.getByPlaceholder("GARC900101HNLRRL09").fill("ABC123");
    await page.getByPlaceholder("Juan").fill("María Fernanda");
    await page.getByPlaceholder("García").fill("García");
    await page.locator('select[name="genero"]').selectOption("F");
    await page.locator('input[name="fecha_nacimiento"]').fill("2012-03-14");
    await page.locator('select[name="id_estado_nacimiento"]').selectOption("19");

    await page.getByRole("button", { name: "Siguiente" }).click();

    await expect(page.getByText("Formato de CURP inválido")).toBeVisible();
  });

  test("AEBNL-29 — registro exitoso navega a beneficiarios", async ({ page }) => {
    qase.id(29);
    qase.title("Registro exitoso navega a beneficiarios");
    qase.suite("Beneficiarios / Registro");

    await loginByUi(page);
    await goToRegisterFromPatients(page);

    // Step 0
    await page.getByPlaceholder("GARC900101HNLRRL09").fill("GARC900101HNLRRL09");
    await page.getByPlaceholder("Juan").fill("María Fernanda");
    await page.getByPlaceholder("García").fill("García");
    await page.locator('select[name="genero"]').selectOption("F");
    await page.locator('input[name="fecha_nacimiento"]').fill("2012-03-14");
    await page.locator('select[name="id_estado_nacimiento"]').selectOption("19");
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Step 1
    await page.getByPlaceholder("Av. Universidad #1234").fill("Av. Universidad #1234");
    await page.getByPlaceholder("Centro").fill("Centro");
    await page.getByPlaceholder("Monterrey").first().fill("Monterrey");
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Step 2
    await page.getByPlaceholder("81 1234 5678").fill("81 2345 6789");
    await page.getByPlaceholder("correo@ejemplo.com").fill("maria.fernanda.garcia@example.com");
    await page.getByPlaceholder("Ana López").fill("Ana López");
    await page.getByPlaceholder("81 9876 5432").fill("81 9876 5432");
    await page.getByRole("button", { name: "Siguiente" }).click();

    // Step 3
    await page.locator('select[name="tipo_cuota"]').selectOption("A");
    await page.getByPlaceholder("Hospital Universitario").fill("Hospital Universitario");
    await page.getByRole("button", { name: "Registrar Beneficiario" }).click();

    await expect(page).toHaveURL(/\/beneficiarios$/);
    await expect(page.getByText("GARC900101HNLRRL09")).toBeVisible();
  });
});

