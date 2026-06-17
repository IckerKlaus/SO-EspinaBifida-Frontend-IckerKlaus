import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { ArrowLeft, StickyNote } from "lucide-react";
import api from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import aebnlLogo from "@assets/aebnllogo.jpg";
import PreRegistroConfirmacion from "@components/PreRegistroConfirmacion";

type PreRegistroForm = {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  fecha_nacimiento: string;
  curp: string;
  estado: string;
  municipio: string;
  telefono: string;
  email: string;
};

type PreRegistroResponse = {
  folio: string;
  mensaje: string;
};

const DOC_SCROLL_CLASS = "doc-scroll-y";

export default function PreRegistro() {
  const [enviado, setEnviado] = useState<PreRegistroResponse | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add(DOC_SCROLL_CLASS);
    return () => {
      document.documentElement.classList.remove(DOC_SCROLL_CLASS);
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PreRegistroForm>({
    defaultValues: {
      nombres: "",
      apellido_paterno: "",
      apellido_materno: "",
      fecha_nacimiento: "",
      curp: "",
      estado: "",
      municipio: "",
      telefono: "",
      email: "",
    },
  });

  const onSubmit = async (data: PreRegistroForm) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const { data: res } = await api.post<PreRegistroResponse>("/preregistro", {
        nombres: data.nombres.trim(),
        apellido_paterno: data.apellido_paterno.trim(),
        apellido_materno: data.apellido_materno.trim(),
        fecha_nacimiento: data.fecha_nacimiento,
        curp: data.curp.trim().toUpperCase(),
        estado: data.estado.trim(),
        municipio: data.municipio.trim(),
        telefono: data.telefono.trim(),
        email: data.email.trim().toLowerCase(),
      });
      setEnviado(res);
      reset();
    } catch (e: unknown) {
      setServerError(
        getUserFriendlyErrorMessage(
          e,
          "No se pudo completar el pre-registro. Revisa los datos e inténtalo de nuevo.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const volverFormulario = () => {
    setEnviado(null);
    setServerError(null);
  };

  return (
    <div
      className="min-h-dvh w-full bg-aebnl-bg"
      style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }}
    >
      <div className="flex flex-col lg:flex-row min-h-dvh lg:items-stretch">
        <div className="flex-1 bg-white flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-10 lg:py-14 border-b-[3px] lg:border-b-0 lg:border-r-[3px] border-aebnl-border lg:min-h-dvh">
          <div className="max-w-xl mx-auto lg:mx-0 lg:ml-5">
            <img src={aebnlLogo} alt="AEBNL Logo" className="w-[240px] sm:w-[300px] lg:w-[340px] h-auto mb-6" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-aebnl-primary tracking-[-0.03em] mb-3">
              Pre-registro en línea
            </h1>
            <p className="text-aebnl-text text-base sm:text-lg leading-relaxed text-justify mb-6">
              Completa el formulario con datos verídicos. Tu CURP debe coincidir con tu fecha de
              nacimiento y cumplir el formato oficial (RENAPO). Al final obtendrás un{" "}
              <strong>folio único</strong> para continuar tu proceso en la asociación.
            </p>
            <div className="flex items-center gap-2 text-sm font-semibold text-aebnl-primary-light">
              <StickyNote size={18} aria-hidden />
              <span>Sin necesidad de cuenta; este trámite es público.</span>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-[520px] xl:w-[560px] shrink-0 bg-aebnl-bg flex flex-col justify-start px-6 sm:px-12 lg:px-14 pt-8 pb-12 sm:pt-10 sm:pb-16 lg:py-14">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-aebnl-primary-light hover:text-aebnl-primary mb-6 w-fit"
          >
            <ArrowLeft size={18} aria-hidden />
            Volver al inicio de sesión
          </Link>

          {enviado ? (
            <PreRegistroConfirmacion
              folio={enviado.folio}
              mensaje={enviado.mensaje}
              onVolver={volverFormulario}
            />
          ) : (
            <div className="card p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-aebnl-primary mb-1 tracking-[-0.02em]">
                Datos del solicitante
              </h2>
              <p className="text-sm text-aebnl-text-muted mb-6">
                Los campos marcados con <span className="text-aebnl-danger font-bold">*</span> son
                obligatorios.
              </p>

              {serverError && (
                <div
                  className="mb-6 rounded-[16px] border-2 border-aebnl-danger bg-aebnl-danger-bg px-4 py-3 text-sm text-[#991b1b] font-semibold"
                  role="alert"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Nombre(s) <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      autoComplete="given-name"
                      {...register("nombres", { required: "Ingresa tu(s) nombre(s)" })}
                    />
                    {errors.nombres && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.nombres.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Apellido paterno <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      autoComplete="family-name"
                      {...register("apellido_paterno", {
                        required: "Ingresa tu apellido paterno",
                      })}
                    />
                    {errors.apellido_paterno && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.apellido_paterno.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Apellido materno <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      {...register("apellido_materno", {
                        required: "Ingresa tu apellido materno",
                      })}
                    />
                    {errors.apellido_materno && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.apellido_materno.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Fecha de nacimiento <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      type="date"
                      {...register("fecha_nacimiento", { required: "Selecciona la fecha" })}
                    />
                    {errors.fecha_nacimiento && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.fecha_nacimiento.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      CURP (18 caracteres) <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input uppercase"
                      maxLength={18}
                      autoComplete="off"
                      spellCheck={false}
                      {...register("curp", {
                        required: "Ingresa tu CURP",
                        minLength: { value: 18, message: "El CURP debe tener 18 caracteres" },
                        maxLength: { value: 18, message: "El CURP debe tener 18 caracteres" },
                        pattern: {
                          value: /^[A-Z0-9]{18}$/i,
                          message: "Solo letras y números, sin espacios",
                        },
                      })}
                    />
                    {errors.curp && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.curp.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Estado (residencia) <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      {...register("estado", { required: "Ingresa el estado" })}
                    />
                    {errors.estado && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.estado.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Municipio <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      {...register("municipio", { required: "Ingresa el municipio" })}
                    />
                    {errors.municipio && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.municipio.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Teléfono (10 dígitos) <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      type="tel"
                      inputMode="numeric"
                      placeholder="ej. 8112345678"
                      {...register("telefono", {
                        required: "Ingresa un teléfono de contacto",
                        validate: (v) => {
                          const d = v.replace(/\D/g, "");
                          let n = d;
                          if (d.length === 11 && d.startsWith("52")) n = d.slice(2);
                          return n.length === 10 || "Debe tener 10 dígitos (opcional +52)";
                        },
                      })}
                    />
                    {errors.telefono && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.telefono.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-extrabold text-aebnl-primary mb-2 block">
                      Correo electrónico <span className="text-aebnl-danger">*</span>
                    </label>
                    <input
                      className="input"
                      type="email"
                      autoComplete="email"
                      {...register("email", {
                        required: "Ingresa un correo válido",
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: "Formato de correo no válido",
                        },
                      })}
                    />
                    {errors.email && (
                      <p className="text-xs text-aebnl-danger font-semibold mt-1.5">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-[30px] border-none bg-aebnl-primary text-white
                             text-lg font-extrabold cursor-pointer transition-all duration-200 mt-2 mb-1
                             hover:bg-aebnl-primary-light disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ fontFamily: "inherit" }}
                >
                  {submitting ? "Enviando…" : "Enviar pre-registro"}
                </button>
              </form>
            </div>
          )}

          <p className="text-center mt-8 text-[13px] text-aebnl-text-muted font-semibold">
            Asociación de Espina Bífida de Nuevo León A.B.P. &copy; 2026
          </p>
        </div>
      </div>
    </div>
  );
}
