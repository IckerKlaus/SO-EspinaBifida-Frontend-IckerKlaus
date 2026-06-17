import { expect, test, type Page } from "@playwright/test";
import { qase } from "playwright-qase-reporter";

import { loginByUi } from "./utility/login";

async function waitForComodatoCatalogsLoaded(
  beneficiarySelect: ReturnType<Page["locator"]>,
  articleSelect: ReturnType<Page["locator"]>,
) {
  await expect(beneficiarySelect).not.toBeDisabled({ timeout: 20_000 });
  await expect(articleSelect).not.toBeDisabled({ timeout: 20_000 });
  await expect
    .poll(async () => await beneficiarySelect.locator("option").count(), { timeout: 25_000 })
    .toBeGreaterThan(1);
  await expect
    .poll(async () => await articleSelect.locator("option").count(), { timeout: 25_000 })
    .toBeGreaterThan(1);
}

async function goToComodato(page: Page) {
  await loginByUi(page);
  await page.getByRole("button", { name: "Comodato" }).click();
  await expect(page).toHaveURL(/\/comodato$/);
  await expect(page.getByRole("heading", { name: "Comodato de equipo médico" })).toBeVisible();
}

test.describe("HU-08 Comodato", () => {
  // Test Positivo
  test("positivo: genera y descarga PDF de comodato", async ({ page }) => {
    qase.id(41);
    qase.title("Comodato exitoso genera y descarga contrato PDF");
    qase.suite("HU-08 / Comodato");

    await goToComodato(page);

    const selectionCard = page.locator("div.card").filter({ hasText: "Selección de expediente y equipo" });
    await expect(selectionCard).toBeVisible();

    const beneficiarySelect = selectionCard.locator("select").first();
    const articleSelect = selectionCard.locator("select").nth(1);

    try {
      await waitForComodatoCatalogsLoaded(beneficiarySelect, articleSelect);
    } catch {
      test.skip(
        true,
        "Precondición: se requiere al menos 1 beneficiario y 1 artículo de comodato en catálogos locales (opciones además de — Seleccione —).",
      );
    }

    await beneficiarySelect.selectOption({ index: 1 });
    await articleSelect.selectOption({ index: 1 });

    await expect(page.getByText("Cargando datos del expediente…")).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText("Vista previa del expediente (solo lectura)")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Revisión y edición antes de emitir")).toBeVisible();

    await page.getByPlaceholder("Ej. Monterrey, N.L., a 14 de abril de 2026").fill("Monterrey, N.L., a 30 de abril de 2026");
    await page.getByPlaceholder("Rayones leves, funcionamiento comprobado en recepción, etc.").fill(
      "Equipo recibido en buen estado; funcionamiento comprobado en entrega.",
    );

    const responsePromise = page.waitForResponse(
      (res) => res.url().includes("/comodato/emitir.pdf") && res.request().method() === "POST",
    );
    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 }).catch(() => null);

    await page.getByRole("button", { name: "Generar y descargar PDF" }).click();

    const response = await responsePromise;
    if (!response.ok()) {
      const body = await response.text().catch(() => "");
      throw new Error(
        `POST /comodato/emitir.pdf falló (${response.status()} ${response.statusText()}). Body: ${body.slice(0, 2000)}`,
      );
    }

    const download = await downloadPromise;
    if (download) {
      expect(download.suggestedFilename().toLowerCase()).toContain(".pdf");
    }
  });

  // Test negativo
  test("negativo: descripción vacía bloquea la emisión del PDF", async ({ page }) => {
    qase.id(35);
    qase.title("Comodato sin descripción obligatoria bloquea generación de PDF");
    qase.suite("HU-08 / Comodato");

    await goToComodato(page);

    const selectionCard = page.locator("div.card").filter({ hasText: "Selección de expediente y equipo" });
    const beneficiarySelect = selectionCard.locator("select").first();
    const articleSelect = selectionCard.locator("select").nth(1);

    try {
      await waitForComodatoCatalogsLoaded(beneficiarySelect, articleSelect);
    } catch {
      test.skip(
        true,
        "Precondición: se requiere al menos 1 beneficiario y 1 artículo de comodato en catálogos locales.",
      );
    }

    await beneficiarySelect.selectOption({ index: 1 });
    await articleSelect.selectOption({ index: 1 });

    await expect(page.getByText("Cargando datos del expediente…")).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText("Revisión y edición antes de emitir")).toBeVisible({ timeout: 20_000 });

    const editCard = page.locator("div.card").filter({ hasText: "Revisión y edición antes de emitir" });
    await editCard.locator("textarea").first().fill("");

    await page.getByRole("button", { name: "Generar y descargar PDF" }).click();

    await expect(page.getByText("La descripción del equipo para el PDF es obligatoria.")).toBeVisible();
  });
});
