import { Page } from "@playwright/test";

export async function loginByUi(page: Page) {
  await page.goto("/");
  await page.getByPlaceholder("usuario@aebnl.org").fill("test@gmail.com");
  await page.getByPlaceholder("••••••••").fill("contrasena123");
  await page.getByRole("button", { name: "Iniciar Sesión" }).click();
}
