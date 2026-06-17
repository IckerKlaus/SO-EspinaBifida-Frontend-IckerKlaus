import { expect, test } from "@playwright/test";

import { loginByUi } from "./utility/login";

test.describe("Citas / agenda", () => {
  test("navega a citas y muestra agenda", async ({ page }) => {
    await loginByUi(page);
    await page.getByRole("button", { name: "Citas" }).click();
    await expect(page).toHaveURL(/\/citas$/);
    await expect(page.getByRole("button", { name: "Agenda" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Disponibilidad" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Nueva cita" })).toBeVisible();
    await expect(page.getByText("Filtros")).toBeVisible();
  });

  test("tab disponibilidad muestra editor", async ({ page }) => {
    await loginByUi(page);
    await page.getByRole("button", { name: "Citas" }).click();
    await page.getByRole("button", { name: "Disponibilidad" }).click();
    await expect(page.getByText("Disponibilidad recurrente")).toBeVisible({ timeout: 15_000 });
  });
});
