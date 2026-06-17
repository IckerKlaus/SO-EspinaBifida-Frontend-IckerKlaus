import { expect, test } from "@playwright/test";
import { qase } from "playwright-qase-reporter";

test.describe("Pre-registro público", () => {
  // Test Positivo
  test("flujo exitoso muestra confirmación y folio", async ({ page }) => {
    qase.id(31);
    qase.title("Preregistro exitoso muestra confirmación y folio");
    qase.suite("Pre-registro");

    await page.goto("/pre-registro");
    await expect(page.getByRole("heading", { name: "Datos del solicitante" })).toBeVisible();
    await page.locator('input[name="nombres"]').fill("Icker");
    await page.locator('input[name="apellido_paterno"]').fill("Villalon");
    await page.locator('input[name="apellido_materno"]').fill("Lozoya");
    await page.locator('input[name="fecha_nacimiento"]').fill("2004-09-24");
    await page.locator('input[name="curp"]').fill("VILI040924HNLLZCA7");
    await page.locator('input[name="estado"]').fill("Nuevo Leon");
    await page.locator('input[name="municipio"]').fill("Monterrey");
    await page.locator('input[name="telefono"]').fill("8181823807");

    await page.locator('input[name="email"]').fill("icker.villalon@gmail.com");

    const responsePromise = page.waitForResponse(
      (res) => res.url().includes("/preregistro") && res.request().method() === "POST",
    );

    await page.getByRole("button", { name: "Enviar pre-registro" }).click();

    const response = await responsePromise;
    if (!response.ok()) {
      const body = await response.text().catch(() => "");
      throw new Error(
        `POST /preregistro falló (${response.status()} ${response.statusText()}). Body: ${body.slice(0, 2000)}`,
      );
    }

    await expect(page.getByRole("heading", { name: "Pre-registro recibido" })).toBeVisible();
    await expect(page.getByTestId("folio-pre-registro")).toBeVisible();
  });
  // Test Negativo
  test("curp inválido bloquea el envío", async ({ page }) => {
    qase.id(32);
    qase.title("Preregistro con CURP inválido bloquea envío");
    qase.suite("Pre-registro");

    await page.goto("/pre-registro");
    await expect(page.getByRole("heading", { name: "Datos del solicitante" })).toBeVisible();

    await page.locator('input[name="nombres"]').fill("Icker");
    await page.locator('input[name="apellido_paterno"]').fill("Villalon");
    await page.locator('input[name="apellido_materno"]').fill("Lozoya");
    await page.locator('input[name="fecha_nacimiento"]').fill("2004-09-24");
    await page.locator('input[name="curp"]').fill("ABC123");
    await page.locator('input[name="estado"]').fill("Nuevo Leon");
    await page.locator('input[name="municipio"]').fill("Monterrey");
    await page.locator('input[name="telefono"]').fill("8181823807");
    await page.locator('input[name="email"]').fill("icker.villalon@gmail.com");

    await page.getByRole("button", { name: "Enviar pre-registro" }).click();

    await expect(page.getByText("El CURP debe tener 18 caracteres")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pre-registro recibido" })).toHaveCount(0);
    await expect(page.getByTestId("folio-pre-registro")).toHaveCount(0);
  });
});
