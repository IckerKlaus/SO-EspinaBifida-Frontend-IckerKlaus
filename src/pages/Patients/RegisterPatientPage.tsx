import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  User,
  MapPin,
  Phone,
  Heart,
  Loader2,
} from "lucide-react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { registerPatient, listarPreRegistros, type PreRegistroData } from "@api/patient";
import type { Patient } from "@schemas/patient";
import { ESTADOS_MEXICO as ESTADOS } from "@constants/estadosMexico";

/* ─── Step config ─── */
const STEPS = [
  { label: "Datos Personales", icon: <User size={18} /> },
  { label: "Dirección", icon: <MapPin size={18} /> },
  { label: "Contacto", icon: <Phone size={18} /> },
  { label: "Médico", icon: <Heart size={18} /> },
];

/* Field names per step — used for per-step validation */
const STEP_FIELDS: (keyof Patient)[][] = [
  // Step 0 – Personal
  [
    "nombres",
    "apellido_paterno",
    "apellido_materno",
    "genero",
    "fecha_nacimiento",
    "ciudad_nacimiento",
    "id_estado_nacimiento",
    "curp",
  ],
  // Step 1 – Address
  [
    "calle_numero",
    "colonia",
    "ciudad",
    "id_estado_residencia",
    "codigo_postal",
  ],
  // Step 2 – Contact
  [
    "tel_celular",
    "tel_casa",
    "tel_trabajo",
    "correo_electronico",
    "contacto_emergencia_nombre",
    "contacto_emergencia_tel",
  ],
  // Step 3 – Medical
  ["tipo_cuota", "tipo_sangre", "usa_valvula", "hospital", "notas"],
];

/* ─── Reusable field wrapper ─── */
function Field({
  label,
  error,
  children,
  required,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-extrabold text-aebnl-primary">
        {label}
        {required && <span className="text-aebnl-danger ml-0.5">*</span>}
      </label>
      {children}
      {error && (
        <span className="text-xs font-semibold text-aebnl-danger">{error}</span>
      )}
    </div>
  );
}

/* ─── Page component ─── */
export default function RegisterPatientPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [preRegistros, setPreRegistros] = useState<PreRegistroData[]>([]);
  const [preRegLoading, setPreRegLoading] = useState(true);
  const [preRegApplied, setPreRegApplied] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    trigger,
    setValue,
    formState: { errors },
  } = useForm<Patient>({
    defaultValues: {
      usa_valvula: "NO",
      genero: undefined,
      tipo_cuota: undefined,
    },
    mode: "onTouched",
  });

  useEffect(() => {
    listarPreRegistros()
      .then(setPreRegistros)
      .catch(() => setPreRegistros([]))
      .finally(() => setPreRegLoading(false));
  }, []);

  const handleSeleccionarPreRegistro = (data: PreRegistroData) => {
    setValue("nombres", data.nombres);
    setValue("apellido_paterno", data.apellido_paterno);
    if (data.apellido_materno) setValue("apellido_materno", data.apellido_materno);
    setValue("fecha_nacimiento", data.fecha_nacimiento);
    setValue("curp", data.curp);
    if (data.telefono) setValue("tel_celular", data.telefono);
    if (data.correo) setValue("correo_electronico", data.correo);
    if (data.municipio_residencia) setValue("ciudad", data.municipio_residencia);
    if (data.estado_residencia) {
      const match = ESTADOS.find(
        (e) => e.nombre.toLowerCase() === data.estado_residencia!.toLowerCase()
      );
      if (match) setValue("id_estado_residencia", match.id);
    }
    setPreRegApplied(data.folio_pre_registro);
  };

  /* Navigate between steps with per-step validation */
  const goNext = async () => {
    const valid = await trigger(STEP_FIELDS[step]);
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  /* Submit */
  const onSubmit: SubmitHandler<Patient> = async (data) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      // Coerce numeric strings from inputs
      const payload: Record<string, unknown> = {
        ...data,
        id_usuario_registro: 1, // TODO: Get user ID from auth context
        id_estado_nacimiento: Number(data.id_estado_nacimiento),
        id_estado_residencia: data.id_estado_residencia
          ? Number(data.id_estado_residencia)
          : undefined,
      };
      if (preRegApplied) {
        payload.folio_pre_registro = preRegApplied;
      }
      await registerPatient(payload as Patient);
      navigate("/beneficiarios");
    } catch (err: unknown) {
      setSubmitError(getUserFriendlyErrorMessage(err, "No se pudo registrar al beneficiario."));
    } finally {
      setSubmitting(false);
    }
  };

  /* ─── Shared input class names ─── */
  const inputCls =
    "input !py-3 !px-4 !rounded-2xl !text-sm";
  const selectCls =
    "input !py-3 !px-4 !rounded-2xl !text-sm appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2012%2012%22%3E%3Cpath%20fill%3D%22%23003c64%22%20d%3D%22M2%204l4%204%204-4%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_16px_center] bg-no-repeat";
  const inputErr = "!border-aebnl-danger";

  /* ─── Step renderers ─── */
  const renderStep0 = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <Field label="CURP" error={errors.curp?.message} required>
        <input
          className={`${inputCls} uppercase ${errors.curp ? inputErr : ""}`}
          placeholder="GARC900101HNLRRL09"
          maxLength={18}
          {...register("curp", {
            required: "El CURP es obligatorio",
            pattern: {
              value: /^[A-Z]{4}[0-9]{6}[HM][A-Z]{2}[A-Z0-9]{4}[0-9]$/,
              message: "Formato de CURP inválido",
            },
          })}
        />
      </Field>

      <Field label="Nombre(s)" error={errors.nombres?.message} required>
        <input
          className={`${inputCls} ${errors.nombres ? inputErr : ""}`}
          placeholder="Juan"
          maxLength={100}
          {...register("nombres", { required: "El nombre es obligatorio" })}
        />
      </Field>

      <Field
        label="Apellido Paterno"
        error={errors.apellido_paterno?.message}
        required
      >
        <input
          className={`${inputCls} ${errors.apellido_paterno ? inputErr : ""}`}
          placeholder="García"
          maxLength={100}
          {...register("apellido_paterno", {
            required: "El apellido paterno es obligatorio",
          })}
        />
      </Field>

      <Field label="Apellido Materno" error={errors.apellido_materno?.message}>
        <input
          className={`${inputCls} ${errors.apellido_materno ? inputErr : ""}`}
          placeholder="López"
          maxLength={100}
          {...register("apellido_materno")}
        />
      </Field>

      <Field label="Género" error={errors.genero?.message} required>
        <select
          className={`${selectCls} ${errors.genero ? inputErr : ""}`}
          {...register("genero", { required: "Selecciona un género" })}
        >
          <option value="">Seleccionar...</option>
          <option value="M">Masculino</option>
          <option value="F">Femenino</option>
        </select>
      </Field>

      <Field
        label="Fecha de Nacimiento"
        error={errors.fecha_nacimiento?.message}
        required
      >
        <input
          type="date"
          className={`${inputCls} ${errors.fecha_nacimiento ? inputErr : ""}`}
          {...register("fecha_nacimiento", {
            required: "La fecha de nacimiento es obligatoria",
          })}
        />
      </Field>

      <Field
        label="Estado de Nacimiento"
        error={errors.id_estado_nacimiento?.message}
        required
      >
        <select
          className={`${selectCls} ${errors.id_estado_nacimiento ? inputErr : ""}`}
          {...register("id_estado_nacimiento", {
            required: "Selecciona un estado",
            valueAsNumber: true,
          })}
        >
          <option value="">Seleccionar...</option>
          {ESTADOS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Ciudad de Nacimiento">
        <input
          className={inputCls}
          placeholder="Monterrey"
          maxLength={100}
          {...register("ciudad_nacimiento")}
        />
      </Field>
    </div>
  );

  const renderStep1 = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="md:col-span-2">
        <Field label="Calle y Número">
          <input
            className={inputCls}
            placeholder="Av. Universidad #1234"
            maxLength={300}
            {...register("calle_numero")}
          />
        </Field>
      </div>

      <Field label="Colonia">
        <input
          className={inputCls}
          placeholder="Centro"
          maxLength={150}
          {...register("colonia")}
        />
      </Field>

      <Field label="Ciudad">
        <input
          className={inputCls}
          placeholder="Monterrey"
          maxLength={100}
          {...register("ciudad")}
        />
      </Field>

      <Field label="Estado de Residencia">
        <select
          className={selectCls}
          {...register("id_estado_residencia", { valueAsNumber: true })}
        >
          <option value="">Seleccionar...</option>
          {ESTADOS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Código Postal">
        <input
          className={inputCls}
          placeholder="64000"
          maxLength={10}
          {...register("codigo_postal")}
        />
      </Field>
    </div>
  );

  const renderStep2 = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <Field label="Teléfono Celular">
        <input
          type="tel"
          className={inputCls}
          placeholder="81 1234 5678"
          maxLength={20}
          {...register("tel_celular")}
        />
      </Field>

      <Field label="Teléfono Casa">
        <input
          type="tel"
          className={inputCls}
          placeholder="81 8765 4321"
          maxLength={20}
          {...register("tel_casa")}
        />
      </Field>

      <Field label="Teléfono Trabajo">
        <input
          type="tel"
          className={inputCls}
          placeholder="81 5555 1234"
          maxLength={20}
          {...register("tel_trabajo")}
        />
      </Field>

      <Field label="Correo Electrónico">
        <input
          type="email"
          className={inputCls}
          placeholder="correo@ejemplo.com"
          maxLength={150}
          {...register("correo_electronico")}
        />
      </Field>

      <Field label="Contacto de Emergencia — Nombre">
        <input
          className={inputCls}
          placeholder="Ana López"
          maxLength={200}
          {...register("contacto_emergencia_nombre")}
        />
      </Field>

      <Field label="Contacto de Emergencia — Teléfono">
        <input
          type="tel"
          className={inputCls}
          placeholder="81 9876 5432"
          maxLength={20}
          {...register("contacto_emergencia_tel")}
        />
      </Field>
    </div>
  );

  const renderStep3 = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <Field label="Tipo de Cuota" error={errors.tipo_cuota?.message} required>
        <select
          className={`${selectCls} ${errors.tipo_cuota ? inputErr : ""}`}
          {...register("tipo_cuota", {
            required: "Selecciona un tipo de cuota",
          })}
        >
          <option value="">Seleccionar...</option>
          <option value="A">Tipo A</option>
          <option value="B">Tipo B</option>
        </select>
      </Field>

      <Field label="Tipo de Sangre">
        <input
          className={inputCls}
          placeholder="O+"
          maxLength={5}
          {...register("tipo_sangre")}
        />
      </Field>

      <Field label="¿Usa Válvula?">
        <select className={selectCls} {...register("usa_valvula")}>
          <option value="NO">No</option>
          <option value="SI">Sí</option>
        </select>
      </Field>

      <Field label="Hospital">
        <input
          className={inputCls}
          placeholder="Hospital Universitario"
          maxLength={200}
          {...register("hospital")}
        />
      </Field>

      <div className="md:col-span-2">
        <Field label="Notas">
          <textarea
            className={`${inputCls} !rounded-2xl min-h-[100px] resize-y`}
            placeholder="Observaciones adicionales..."
            {...register("notas")}
          />
        </Field>
      </div>
    </div>
  );

  const stepRenderers = [renderStep0, renderStep1, renderStep2, renderStep3];

  /* ─── JSX ─── */
  const isLast = step === STEPS.length - 1;

  return (
    <div className="max-w-[860px] mx-auto w-full">
      {/* Back link */}
      <button
        type="button"
        onClick={() => navigate("/beneficiarios")}
        className="inline-flex items-center gap-2 text-sm font-bold text-aebnl-primary-light
                   cursor-pointer bg-transparent border-none mb-6 hover:underline"
        style={{ fontFamily: "inherit" }}
      >
        <ArrowLeft size={16} /> Volver a Beneficiarios
      </button>

      {/* Pre-registro selection */}
      <div className="card p-6 mb-6">
        <h3 className="text-base font-extrabold text-aebnl-primary mb-3">
          Pre-registros pendientes
        </h3>
        {preRegLoading ? (
          <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-4 justify-center">
            <Loader2 size={16} className="animate-spin" /> Cargando pre-registros...
          </div>
        ) : preRegistros.length === 0 ? (
          <p className="text-sm text-aebnl-text-muted text-center py-4">
            No hay pre-registros pendientes.
          </p>
        ) : preRegApplied ? (
          <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-green-50 border border-green-200">
            <span className="inline-flex items-center gap-2 text-green-700 text-sm font-bold">
              <Check size={16} /> Datos cargados del folio {preRegApplied}
            </span>
            <button
              type="button"
              onClick={() => setPreRegApplied(null)}
              className="text-xs font-bold text-aebnl-text-muted hover:text-aebnl-primary bg-transparent border-none cursor-pointer"
              style={{ fontFamily: "inherit" }}
            >
              Cambiar
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto">
            {preRegistros.map((pr) => (
              <button
                key={pr.id_pre_registro}
                type="button"
                onClick={() => handleSeleccionarPreRegistro(pr)}
                className="flex items-center justify-between px-4 py-3 rounded-2xl border-2 border-aebnl-border
                           bg-white hover:border-aebnl-primary hover:bg-aebnl-accent-soft
                           transition-all cursor-pointer text-left"
                style={{ fontFamily: "inherit" }}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-aebnl-primary">
                    {pr.nombres} {pr.apellido_paterno} {pr.apellido_materno ?? ""}
                  </span>
                  <span className="text-xs text-aebnl-text-muted">
                    {pr.correo ?? "Sin correo"}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-aebnl-primary-light bg-aebnl-bg px-3 py-1.5 rounded-xl">
                  {pr.folio_pre_registro}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Card */}
      <div className="card p-0">
        {/* Step indicator */}
        <div className="px-8 pt-8 pb-4">
          <div className="flex items-center justify-between mb-2">
            {STEPS.map((s, i) => {
              const done = i < step;
              const active = i === step;
              return (
                <div key={i} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center
                        text-sm font-bold transition-all duration-300
                        ${done
                          ? "bg-aebnl-success text-white"
                          : active
                            ? "bg-aebnl-primary text-white"
                            : "bg-aebnl-bg text-aebnl-text-muted border-2 border-aebnl-border"
                        }`}
                    >
                      {done ? <Check size={18} /> : s.icon}
                    </div>
                    <span
                      className={`text-xs font-bold whitespace-nowrap transition-colors duration-300
                        ${active ? "text-aebnl-primary" : "text-aebnl-text-muted"}`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {/* Connector line */}
                  {i < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-3 mt-[-20px] rounded transition-colors duration-300
                        ${i < step ? "bg-aebnl-success" : "bg-aebnl-border"}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="border-b border-aebnl-border" />

        {/* Form body */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div key={step} className="px-8 py-8">
            {stepRenderers[step]()}
          </div>

          {/* Error banner */}
          {submitError && (
            <div className="mx-8 mb-4 px-5 py-3 rounded-2xl bg-aebnl-danger-bg text-aebnl-danger text-sm font-bold">
              {submitError}
            </div>
          )}

          {/* Footer actions */}
          <div className="px-8 pb-8 flex justify-between items-center">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className={`btn-outline !rounded-[30px] !px-6 !py-3 !text-sm !font-bold
                ${step === 0 ? "opacity-40 !cursor-not-allowed" : ""}`}
              style={{ fontFamily: "inherit" }}
            >
              <ArrowLeft size={16} /> Anterior
            </button>

            {isLast ? (
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary !gap-2"
                style={{ fontFamily: "inherit" }}
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Check size={18} />
                )}
                {submitting ? "Guardando..." : "Registrar Beneficiario"}
              </button>
            ) : (
              <button
                type="button"
                onClick={goNext}
                className="btn-primary !gap-2"
                style={{ fontFamily: "inherit" }}
              >
                Siguiente <ArrowRight size={18} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
