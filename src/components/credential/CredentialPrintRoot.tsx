import type { BeneficiaryListRow } from "@constants/api";
import { estadoAbbrev } from "@constants/estados";

const ORG_FOOTER = {
  name: "ASOCIACIÓN DE ESPINA BÍFIDA DE NUEVO LEÓN ABP",
  address: "Julián Villagrán #344 Sur, Centro C.P. 64000 Monterrey, N.L.",
  contact: "Teléfono: (81) 1366-0105  Cel: (81) 8354-2033  www.espinabifida.org.mx",
} as const;

const MONTHS_ES = [
  "Ene.",
  "Feb.",
  "Mar.",
  "Abr.",
  "May.",
  "Jun.",
  "Jul.",
  "Ago.",
  "Sep.",
  "Oct.",
  "Nov.",
  "Dic.",
];

function formatDateCred(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(`${iso}T12:00:00`);
    return `${d.getDate()}/${MONTHS_ES[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
  } catch {
    return "—";
  }
}

function fullNameUpper(b: BeneficiaryListRow): string {
  return [b.nombres, b.apellido_paterno, b.apellido_materno]
    .filter((x) => x && String(x).trim())
    .join(" ")
    .toUpperCase();
}

function addressLine(b: BeneficiaryListRow): string {
  const calle = typeof b.calle_numero === "string" ? b.calle_numero.trim() : "";
  const col = typeof b.colonia === "string" ? b.colonia.trim() : "";
  const parts = [calle, col].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function ciudadResidencia(b: BeneficiaryListRow): string {
  const c = typeof b.ciudad === "string" ? b.ciudad.trim() : "";
  return c || "—";
}

function padecimientoDisplay(b: BeneficiaryListRow): string {
  if (typeof b.padecimiento === "string" && b.padecimiento.trim()) return b.padecimiento.trim();
  const teb = typeof b.tipo_espina_bifida === "string" ? b.tipo_espina_bifida.trim() : "";
  if (teb) return teb.replace(/_/g, " ");
  const n = typeof b.notas === "string" ? b.notas.trim() : "";
  if (n) {
    const lines = n
      .split(/\n|,/)
      .map((s: string) => s.trim())
      .filter(Boolean);
    if (lines.length) return lines.slice(0, 2).join(" · ");
  }
  return "—";
}

function padresText(b: BeneficiaryListRow): string {
  const ps =
    typeof b.nombre_padre === "string" && b.nombre_padre.trim()
      ? b.nombre_padre.trim().toUpperCase()
      : "";
  const ms =
    typeof b.nombre_madre === "string" && b.nombre_madre.trim()
      ? b.nombre_madre.trim().toUpperCase()
      : "";
  if (!ps && !ms) return "—";
  if (ps && ms) return `${ps}\n${ms}`;
  return ps || ms;
}

function trimStr(v: string | null | undefined): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Correo para el bloque de emergencia: campo dedicado o, si no existe, correo general. */
function emergenciaCorreo(b: BeneficiaryListRow): string {
  const raw = b.contacto_emergencia_correo;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return trimStr(b.correo_electronico);
}

const printCss = `
  @page { size: landscape; margin: 0; }
  html, body {
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .print-sheet {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    width: 100%;
    min-height: 100vh;
    display: flex;
    justify-content: flex-start;
    align-items: flex-start;
  }
  .credential-pair {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 0;
    margin: 0;
    padding: 0;
    border: 0.4mm solid #0d47a1;
    border-radius: 0;
    box-sizing: border-box;
    background: #fff;
    box-shadow: 0 0 0 0.15mm rgba(13, 71, 161, 0.15);
  }
  .credential-pair .card {
    width: 86mm;
    min-height: 54mm;
    height: auto;
    align-self: stretch;
    border: none;
    border-radius: 0;
    box-sizing: border-box;
    padding: 0;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #1a1a1a;
    background: #fff;
    font-size: 5.1pt;
    line-height: 1.2;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
  }
  .credential-pair .card-front {
    border-right: 0.35mm solid #0d47a1;
    background: linear-gradient(165deg, #e8f4fc 0%, #ffffff 28%, #ffffff 100%);
  }
  .credential-pair .card-back {
    font-size: 4.9pt;
    background: linear-gradient(165deg, #fffaf3 0%, #ffffff 22%, #ffffff 100%);
  }
  .front-inner, .back-inner {
    padding: 1.6mm 2mm 1.4mm;
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .front-top {
    display: flex;
    gap: 1.8mm;
    align-items: flex-start;
    margin-bottom: 0.8mm;
  }
  .logo-wrap {
    flex-shrink: 0;
    padding: 0.4mm 0.6mm;
    background: #fff;
    border: 0.2mm solid #b3d4fc;
  }
  .logo { height: 10mm; width: auto; object-fit: contain; display: block; }
  .folio-stack {
    flex: 1;
    min-width: 0;
    text-align: center;
    padding: 0.3mm 1mm 0.5mm;
    background: #fff;
    border: 0.25mm solid #90caf9;
    border-radius: 0;
  }
  .folio-num {
    font-weight: 900;
    font-size: 8pt;
    color: #0d47a1;
    letter-spacing: 0.03em;
  }
  .folio-lbl {
    font-size: 4pt;
    font-weight: 800;
    color: #1565c0;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-top: 0.2mm;
  }
  .dates-inline {
    display: flex;
    justify-content: center;
    gap: 3mm;
    margin-top: 0.5mm;
  }
  .date-cell { text-align: center; }
  .date-val { font-weight: 800; font-size: 5.4pt; color: #1a237e; }
  .lbl {
    font-size: 3.9pt;
    font-weight: 700;
    color: #546e7a;
    margin-top: 0.15mm;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .lbl-dark { color: #37474f; }
  .photo {
    width: 12.5mm;
    height: 15.5mm;
    object-fit: cover;
    flex-shrink: 0;
    border-radius: 0;
    border: 0.3mm solid #0d47a1;
    background: linear-gradient(135deg, #eceff1, #cfd8dc);
  }
  .name-strip {
    margin: 0.3mm 0 0.5mm;
    padding-bottom: 0.35mm;
    border-bottom: 0.35mm solid #ff9800;
  }
  .name-main {
    font-size: 6.8pt;
    font-weight: 900;
    letter-spacing: 0.02em;
    color: #0d2137;
    line-height: 1.1;
  }
  .field-block { margin-top: 0.35mm; }
  .val { font-weight: 700; color: #212121; word-break: break-word; }
  .grid-2 {
    display: flex;
    gap: 2.5mm;
    margin-top: 0.35mm;
  }
  .grid-2 > div { flex: 1; min-width: 0; }
  .phones {
    display: flex;
    gap: 1.5mm;
    margin-top: 0.5mm;
    padding-top: 0.45mm;
    border-top: 0.2mm dashed #b0bec5;
    justify-content: space-between;
  }
  .phones > div { flex: 1; min-width: 0; text-align: center; }
  .phones .val { font-size: 4.9pt; }
  .phones .lbl { font-size: 3.6pt; }

  .back-strip {
    display: flex;
    gap: 0;
    margin: 0 0 0.6mm 0;
    background: #e3f2fd;
    border: 0.2mm solid #90caf9;
    border-radius: 0;
  }
  .back-strip > div {
    flex: 1;
    text-align: center;
    padding: 0.45mm 0.6mm;
    border-right: 0.15mm solid #bbdefb;
  }
  .back-strip > div:last-child { border-right: none; }
  .back-strip .val { font-size: 5pt; font-weight: 800; color: #0d47a1; }
  .back-strip .lbl { font-size: 3.6pt; margin-top: 0.2mm; }

  .emergency-box {
    margin: 0 0 0.45mm 0;
    padding: 0.5mm 0.65mm 0.55mm;
    background: #fff8e1;
    border: 0.3mm solid #ffb74d;
    border-radius: 0;
  }
  .emergency-title {
    font-size: 4.1pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #e65100;
    margin-bottom: 0.35mm;
    padding-bottom: 0.2mm;
    border-bottom: 0.2mm solid #ffcc80;
  }
  .emergency-row {
    margin-top: 0.28mm;
  }
  .emergency-row:first-of-type { margin-top: 0; }
  .emergency-row .val { font-size: 4.95pt; }
  .emergency-row .lbl { font-size: 3.7pt; color: #5d4037; }

  .back-meta {
    display: flex;
    gap: 2mm;
    margin-top: 0.25mm;
  }
  .back-meta > div { flex: 1; min-width: 0; }
  .hospital-line {
    margin-top: 0.3mm;
    padding-top: 0.25mm;
    border-top: 0.15mm solid #e0e0e0;
  }
  .hospital-line .val { font-size: 4.8pt; }

  .footer-org {
    margin-top: auto;
    padding: 0.45mm 0.35mm 0;
    background: #0d47a1;
    color: #fff;
    text-align: center;
    font-size: 3.5pt;
    line-height: 1.22;
    flex-shrink: 0;
  }
  .footer-org .org-name { font-weight: 800; font-size: 3.7pt; letter-spacing: 0.02em; }
  .footer-org .org-muted { opacity: 0.95; font-weight: 500; }
`;

interface CredentialPrintRootProps {
  beneficiary: BeneficiaryListRow;
  logoUrl: string;
  photoUrl: string | null;
}

export default function CredentialPrintRoot({ beneficiary: b, logoUrl, photoUrl }: CredentialPrintRootProps) {
  const folio = b.folio;
  const fechaExp = formatDateCred(b.fecha_alta ?? b.fecha_creacion);
  const vigencia = formatDateCred(b.membresia_vence);
  const lugarNac = [
    (b.ciudad_nacimiento && String(b.ciudad_nacimiento).trim()) || "",
    estadoAbbrev(b.id_estado_nacimiento),
  ]
    .filter((x) => x && x !== "—")
    .join(", ");

  const telCasa = trimStr(b.tel_casa);
  const telTrab = trimStr(b.tel_trabajo);
  const telCel = trimStr(b.tel_celular);

  const emergNombre = trimStr(b.contacto_emergencia_nombre);
  const emergTel = trimStr(b.contacto_emergencia_tel);
  const emergCorreo = emergenciaCorreo(b);

  const sangre = trimStr(b.tipo_sangre) || "—";
  const valvula =
    b.usa_valvula === "SI" ? "SÍ" : b.usa_valvula === "NO" ? "NO" : trimStr(b.usa_valvula) || "—";
  const hospital = trimStr(b.hospital) || "—";

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: printCss }} />

      <div className="print-sheet">
        <div className="credential-pair">
          <div className="card card-front">
            <div className="front-inner">
              <div className="front-top">
                <div className="logo-wrap">
                  <img className="logo" src={logoUrl} alt="" />
                </div>
                <div className="folio-stack">
                  <div className="folio-num">{folio}</div>
                  <div className="folio-lbl">Folio</div>
                  <div className="dates-inline">
                    <div className="date-cell">
                      <div className="date-val">{fechaExp}</div>
                      <div className="lbl lbl-dark">Fecha exp.</div>
                    </div>
                    <div className="date-cell">
                      <div className="date-val">{vigencia}</div>
                      <div className="lbl lbl-dark">Vigencia</div>
                    </div>
                  </div>
                </div>
                {photoUrl ? (
                  <img className="photo" src={photoUrl} alt="" />
                ) : (
                  <div className="photo" />
                )}
              </div>

              <div className="name-strip">
                <div className="name-main">{fullNameUpper(b)}</div>
                <div className="lbl">Nombre completo</div>
              </div>

              <div className="field-block">
                <div className="val">{addressLine(b)}</div>
                <div className="lbl">Dirección</div>
              </div>

              <div className="grid-2">
                <div>
                  <div className="val">{ciudadResidencia(b)}</div>
                  <div className="lbl">Ciudad</div>
                </div>
                <div>
                  <div className="val">{estadoAbbrev(b.id_estado_residencia)}</div>
                  <div className="lbl">Estado</div>
                </div>
              </div>

              <div className="field-block" style={{ marginTop: "0.35mm" }}>
                <div className="val" style={{ fontSize: "5pt", whiteSpace: "pre-line" }}>
                  {padresText(b)}
                </div>
                <div className="lbl">Nombre de padres o tutores</div>
              </div>

              <div className="phones">
                <div>
                  <div className="val">{telCasa || "—"}</div>
                  <div className="lbl">Tel. casa</div>
                </div>
                <div>
                  <div className="val">{telTrab || "—"}</div>
                  <div className="lbl">Tel. trabajo</div>
                </div>
                <div>
                  <div className="val">{telCel || "—"}</div>
                  <div className="lbl">Tel. celular</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card card-back">
            <div className="back-inner">
              <div className="back-strip">
                <div>
                  <div className="val" style={{ fontSize: "4.8pt", lineHeight: 1.15 }}>
                    {padecimientoDisplay(b)}
                  </div>
                  <div className="lbl">Padecimiento</div>
                </div>
                <div>
                  <div className="val">{sangre}</div>
                  <div className="lbl">Tipo de sangre</div>
                </div>
                <div>
                  <div className="val">{valvula}</div>
                  <div className="lbl">¿Válvula?</div>
                </div>
              </div>

              <div className="emergency-box">
                <div className="emergency-title">Contacto de emergencia</div>
                <div className="emergency-row">
                  <div className="val">{emergNombre || "—"}</div>
                  <div className="lbl">En caso de accidente avisar a</div>
                </div>
                <div className="emergency-row">
                  <div className="val">{emergTel || "—"}</div>
                  <div className="lbl">Teléfono</div>
                </div>
                <div className="emergency-row">
                  <div className="val" style={{ wordBreak: "break-all" }}>
                    {emergCorreo || "—"}
                  </div>
                  <div className="lbl">Correo electrónico</div>
                </div>
              </div>

              <div className="back-meta">
                <div>
                  <div className="val">{formatDateCred(b.fecha_nacimiento)}</div>
                  <div className="lbl">Fecha de nacimiento</div>
                </div>
                <div style={{ flex: 1.3 }}>
                  <div className="val">{lugarNac || "—"}</div>
                  <div className="lbl">Lugar de nacimiento</div>
                </div>
              </div>

              <div className="hospital-line">
                <div className="val">{hospital}</div>
                <div className="lbl">Hospital de atención</div>
              </div>

              <div className="footer-org">
                <div className="org-name">{ORG_FOOTER.name}</div>
                <div className="org-muted">{ORG_FOOTER.address}</div>
                <div className="org-muted">{ORG_FOOTER.contact}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
