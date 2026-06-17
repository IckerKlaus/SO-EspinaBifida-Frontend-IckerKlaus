import { renderToStaticMarkup } from "react-dom/server";
import { API_BASE_URL, type BeneficiaryListRow } from "@constants/api";
import logoSrc from "@assets/aebnllogo.jpg";
import CredentialPrintRoot from "./CredentialPrintRoot";

function resolveAssetUrl(importUrl: string): string {
  return new URL(importUrl, window.location.origin).href;
}

function resolvePhotoUrl(url: string | null | undefined): string | null {
  if (url == null) return null;
  const u = String(url).trim();
  if (!u) return null;
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  const base = API_BASE_URL.replace(/\/$/, "");
  return `${base}${u.startsWith("/") ? u : `/${u}`}`;
}

function afterImagesLoaded(doc: Document, then: () => void): void {
  const imgs = Array.from(doc.images).filter((img) => !img.complete);
  if (imgs.length === 0) {
    requestAnimationFrame(then);
    return;
  }
  let left = imgs.length;
  const step = () => {
    left--;
    if (left <= 0) then();
  };
  imgs.forEach((img) => {
    img.addEventListener("load", step, { once: true });
    img.addEventListener("error", step, { once: true });
  });
}

/**
 * Imprime frente y reverso en papel horizontal, credencial arriba a la izquierda.
 * Usa un iframe oculto en la misma página — no abre pestañas ni ventanas (evita bloqueo de popups y `about:blank`).
 */
export function printCredential(b: BeneficiaryListRow): void {
  const logoUrl = resolveAssetUrl(logoSrc);
  const photoUrl = resolvePhotoUrl(b.fotografia_url);

  const inner = renderToStaticMarkup(
    <CredentialPrintRoot beneficiary={b} logoUrl={logoUrl} photoUrl={photoUrl} />,
  );

  const docHtml = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width"/><title>Credencial</title></head><body>${inner}</body></html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("title", "Impresión de credencial");
  iframe.setAttribute("aria-hidden", "true");
  Object.assign(iframe.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "0",
    height: "0",
    border: "0",
    opacity: "0",
    pointerEvents: "none",
  });
  document.body.appendChild(iframe);

  const idoc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!idoc || !win) {
    iframe.remove();
    return;
  }

  idoc.open();
  idoc.write(docHtml);
  idoc.close();

  const cleanup = () => {
    iframe.remove();
  };

  const runPrint = () => {
    afterImagesLoaded(idoc, () => {
      let done = false;

      const onAfterPrint = () => {
        safeCleanup();
      };

      const safeCleanup = () => {
        if (done) return;
        done = true;
        window.clearTimeout(fallbackTimer);
        win.removeEventListener("afterprint", onAfterPrint);
        cleanup();
      };

      win.addEventListener("afterprint", onAfterPrint);
      const fallbackTimer = window.setTimeout(safeCleanup, 90_000);

      try {
        win.focus();
        win.print();
      } catch {
        safeCleanup();
      }
    });
  };

  // El documento del iframe está listo en el mismo tick; las imágenes pueden ser asíncronas.
  requestAnimationFrame(runPrint);
}
