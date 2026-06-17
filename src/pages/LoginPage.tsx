import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, StickyNote } from "lucide-react";
import aebnlLogo from "@assets/aebnllogo.jpg";
import { useAuth } from "@contexts/AuthContext";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const correo = email.trim();
    if (!correo || !password) {
      setError(
        "Escribe el correo electrónico que te asignaron y tu contraseña. Ambos campos son obligatorios para entrar al sistema.",
      );
      return;
    }
    setSubmitting(true);
    try {
      await login(correo, password);
    } catch (err) {
      setError(
        getUserFriendlyErrorMessage(
          err,
          "No se pudo iniciar sesión. Revisa correo y contraseña o inténtalo de nuevo.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen min-h-0 min-w-0" style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }}>
      {/* Left side — branding */}
      <div className="flex-1 min-w-0 bg-white flex flex-col justify-center px-8 sm:px-12 lg:px-20 py-[60px] relative overflow-hidden">
        <div className="relative z-[1] ml-5">
          <img src={aebnlLogo} alt="AEBNL Logo" className="w-[340px] h-auto mb-8" />
          <p className="text-aebnl-text text-xl leading-relaxed max-w-[580px] px-10 text-justify">
            Sistema integral de gestión para el seguimiento de beneficiarios,
            citas médicas, membresías e inventario de la AEBNL.
          </p>
          <div className="flex gap-12 mt-[60px] border-l-[5px] border-l-aebnl-primary pl-10">
            <div className="text-left">
              <div className="text-5xl font-extrabold text-aebnl-primary tracking-[-0.03em] leading-none">
                1,167+
              </div>
              <div className="text-[15px] text-aebnl-primary mt-2 font-semibold">Familias integradas</div>
            </div>
            <div className="text-left">
              <div className="text-5xl font-extrabold text-aebnl-primary tracking-[-0.03em] leading-none">
                30+
              </div>
              <div className="text-[15px] text-aebnl-primary mt-2 font-semibold">Años de servicio</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side — login form */}
      <div
        className="w-full max-w-[480px] shrink-0 min-w-0 bg-aebnl-bg flex flex-col justify-center px-8 sm:px-12 md:px-20 py-[60px]
                      border-l-[3px] border-l-aebnl-border"
      >
        <h2 className="text-[40px] font-extrabold text-aebnl-primary mb-3 tracking-[-0.03em]">
          Iniciar Sesión
        </h2>
        <p className="text-base text-aebnl-text-muted mb-10">
          Ingresa tus credenciales para acceder al portal.
        </p>

        {error && (
          <div
            className="mb-4 p-3 rounded-xl bg-red-50 text-sm text-red-800 border border-red-200 max-w-full min-w-0 wrap-break-word"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="text-sm font-extrabold text-aebnl-primary mb-2.5 block">
              Usuario / Correo Electrónico
            </label>
            <input
              className="input"
              type="text"
              placeholder="usuario@aebnl.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              disabled={submitting}
            />
          </div>
          <div className="mb-6">
            <label className="text-sm font-extrabold text-aebnl-primary mb-2.5 block">
              Contraseña
            </label>
            <div className="relative">
              <input
                className="input pr-12"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={submitting}
              />
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-aebnl-text-muted
                           hover:text-aebnl-primary transition-colors disabled:opacity-50"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={submitting}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-4 rounded-[30px] border-none bg-aebnl-primary text-white
                       text-lg font-extrabold cursor-pointer transition-all duration-200 mt-3
                       hover:bg-aebnl-primary-light disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ fontFamily: "inherit" }}
            disabled={submitting}
          >
            {submitting ? "Ingresando…" : "Iniciar Sesión"}
          </button>
        </form>

        <div className="text-center text-aebnl-text-muted text-sm font-semibold my-8 relative">
          <span className="bg-aebnl-bg px-4 relative">¿Eres beneficiario nuevo?</span>
        </div>
        <Link
          to="/pre-registro"
          className="block text-center py-4 rounded-[20px] border-2 border-aebnl-border-strong
                     text-aebnl-primary font-extrabold text-base cursor-pointer bg-white
                     transition-all duration-200 w-full no-underline"
          style={{ fontFamily: "inherit" }}
        >
          <span className="flex items-center justify-center gap-2">
            <StickyNote size={18} /> Formulario de Pre-Registro
          </span>
        </Link>

        <div className="text-center mt-10 text-[13px] text-aebnl-text-muted font-semibold">
          Asociación de Espina Bífida de Nuevo León A.B.P. &copy; 2026
        </div>
      </div>
    </div>
  );
}
