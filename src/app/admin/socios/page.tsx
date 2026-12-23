
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Search,
  Users,
  UserPlus,
  Pencil,
  KeyRound,
  UserCheck,
  UserX,
} from "lucide-react";

type Socio = {
  id: string;
  name: string;
  accionNumber: string;
  email: string | null;
  createdAt: string;
  activo: boolean;
};

export default function SociosPage() {
  const [socios, setSocios] = useState<Socio[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");
const [socioSeleccionado, setSocioSeleccionado] = useState<Socio | null>(null);
const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);
const [modalContrasenaAbierto, setModalContrasenaAbierto] = useState(false);
const [nuevaContrasena, setNuevaContrasena] = useState("");
const [confirmarContrasena, setConfirmarContrasena] = useState("");

  const [formulario, setFormulario] = useState({
    accionNumber: "",
    name: "",
    email: "",
    password: "",
    confirmarPassword: "",
  });

  useEffect(() => {
    async function obtenerSocios() {
      try {
        const response = await fetch("/api/admin/socios");

        if (!response.ok) {
          throw new Error("No fue posible obtener los socios");
        }

        const data: Socio[] = await response.json();
        setSocios(data);
      } catch (error) {
        console.error(error);
        setError("Ocurrió un error al cargar los socios.");
      } finally {
        setCargando(false);
      }
    }

    obtenerSocios();
  }, []);

  const sociosFiltrados = socios.filter((socio) => {
    const termino = busqueda.toLowerCase();

    return (
      socio.name.toLowerCase().includes(termino) ||
      socio.accionNumber.toLowerCase().includes(termino)
    );
  });

  const sociosActivos = socios.filter((socio) => socio.activo).length;
const sociosInactivos = socios.length - sociosActivos;
  async function registrarSocio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMensaje("");
    setErrorFormulario("");

    if (formulario.password !== formulario.confirmarPassword) {
      setErrorFormulario("Las contraseñas no coinciden.");
      return;
    }

    if (formulario.password.length < 8) {
      setErrorFormulario(
        "La contraseña debe tener al menos 8 caracteres."
      );
      return;
    }

    setGuardando(true);

    try {
      const response = await fetch("/api/admin/socios", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accionNumber: formulario.accionNumber,
          name: formulario.name,
          email: formulario.email,
          password: formulario.password,
        }),
      });

      const data: Socio & { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "No fue posible registrar al socio."
        );
      }

      setSocios((actuales) =>
        [...actuales, data].sort((a, b) =>
          a.name.localeCompare(b.name, "es")
        )
      );

      setFormulario({
        accionNumber: "",
        name: "",
        email: "",
        password: "",
        confirmarPassword: "",
      });

      setMensaje("Socio registrado correctamente.");
      setModalAbierto(false);
    } catch (error) {
      setErrorFormulario(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al registrar al socio."
      );
    } finally {
      setGuardando(false);
    }
  }

async function actualizarSocio(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (!socioSeleccionado) return;

  setErrorFormulario("");
  setMensaje("");
  setGuardando(true);

  const formularioEdicion = event.currentTarget;
  const datos = new FormData(formularioEdicion);

  const datosSocio = {
    accionNumber: String(datos.get("accionNumber") || ""),
    name: String(datos.get("name") || ""),
    email: String(datos.get("email") || ""),
  };

  try {
    const response = await fetch(
      `/api/admin/socios/${socioSeleccionado.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datosSocio),
      }
    );

    const data: Socio & { error?: string } = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "No fue posible actualizar al socio.");
    }

    setSocios((actuales) =>
      actuales.map((socio) =>
        socio.id === data.id ? data : socio
      ).sort((a, b) => a.name.localeCompare(b.name, "es"))
    );

    setSocioSeleccionado(null);
    setModalEdicionAbierto(false);
    setMensaje("Información del socio actualizada correctamente.");
  } catch (error) {
    setErrorFormulario(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al actualizar al socio."
    );
  } finally {
    setGuardando(false);
  }
}


async function restablecerContrasena(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (!socioSeleccionado) return;

  setErrorFormulario("");
  setMensaje("");

  if (nuevaContrasena.length < 8) {
    setErrorFormulario("La contraseña debe tener al menos 8 caracteres.");
    return;
  }

  if (nuevaContrasena !== confirmarContrasena) {
    setErrorFormulario("Las contraseñas no coinciden.");
    return;
  }

  setGuardando(true);

  try {
    const response = await fetch(
      `/api/admin/socios/${socioSeleccionado.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password: nuevaContrasena,
        }),
      }
    );

    const data: { message?: string; error?: string } =
      await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "No fue posible restablecer la contraseña."
      );
    }

    setModalContrasenaAbierto(false);
    setSocioSeleccionado(null);
    setNuevaContrasena("");
    setConfirmarContrasena("");
    setMensaje("Contraseña restablecida correctamente.");
  } catch (error) {
    setErrorFormulario(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al restablecer la contraseña."
    );
  } finally {
    setGuardando(false);
  }
}

async function cambiarEstadoSocio(socio: Socio) {
  const nuevoEstado = !socio.activo;

  const confirmar = window.confirm(
    nuevoEstado
      ? `¿Deseas reactivar a ${socio.name}?`
      : `¿Deseas dar de baja a ${socio.name}?`
  );

  if (!confirmar) return;

  setMensaje("");
  setError("");
  setGuardando(true);

  try {
    const response = await fetch(
      `/api/admin/socios/${socio.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          activo: nuevoEstado,
        }),
      }
    );

    const data: {
      message?: string;
      socio?: Socio;
      error?: string;
    } = await response.json();

    if (!response.ok || !data.socio) {
      throw new Error(
        data.error || "No fue posible cambiar el estado del socio."
      );
    }

    setSocios((actuales) =>
      actuales.map((item) =>
        item.id === data.socio!.id ? data.socio! : item
      )
    );

    setMensaje(data.message || "Estado actualizado correctamente.");
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al cambiar el estado."
    );
  } finally {
    setGuardando(false);
  }
}
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Socios
          </h1>
          <p className="mt-1 text-gray-500">
            Administración del padrón de socios del club.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorFormulario("");
            setMensaje("");
            setModalAbierto(true);
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white hover:bg-emerald-800"
        >
          <UserPlus size={18} />
          Agregar socio
        </button>
      </div>

      {mensaje && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {mensaje}
        </p>
      )}
<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
  {/* Total de socios */}
  <div className="rounded-xl border bg-white p-5 shadow-sm">
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-emerald-100 p-3 text-emerald-700">
        <Users size={22} />
      </div>
      <div>
        <p className="text-sm text-gray-500">Total de socios</p>
        <p className="text-2xl font-bold text-gray-800">
          {socios.length}
        </p>
      </div>
    </div>
  </div>

  {/* Socios activos */}
  <div className="rounded-xl border bg-white p-5 shadow-sm">
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-green-100 p-3 text-green-700">
        <UserCheck size={22} />
      </div>
      <div>
        <p className="text-sm text-gray-500">Socios activos</p>
        <p className="text-2xl font-bold text-gray-800">
          {sociosActivos}
        </p>
      </div>
    </div>
  </div>

  {/* Socios inactivos */}
  <div className="rounded-xl border bg-white p-5 shadow-sm">
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-red-100 p-3 text-red-700">
        <UserX size={22} />
      </div>
      <div>
        <p className="text-sm text-gray-500">Socios inactivos</p>
        <p className="text-2xl font-bold text-gray-800">
          {sociosInactivos}
        </p>
      </div>
    </div>
  </div>
</div>

<div className="relative">
  <Search
    size={18}
    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
  />
  <input
    type="text"
    value={busqueda}
    onChange={(event) => setBusqueda(event.target.value)}
    placeholder="Buscar por nombre o número de acción..."
    className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
  />
</div>
                {cargando ? (
          <p className="py-8 text-center text-gray-500">
            Cargando socios...
          </p>
        ) : error ? (
          <p className="py-8 text-center text-red-600">
            {error}
          </p>
        ) : sociosFiltrados.length === 0 ? (
          <p className="py-8 text-center text-gray-500">
            No se encontraron socios.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600">
                  <th className="px-4 py-3 font-semibold">Número de acción</th>
                  <th className="px-4 py-3 font-semibold">Nombre</th>
                  <th className="px-4 py-3 font-semibold">Correo electrónico</th>
                  <th className="px-4 py-3 font-semibold">Fecha de registro</th>
                  <th className="px-4 py-3 font-semibold text-center">Estado</th>
                  <th className="px-4 py-3 font-semibold text-center">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {sociosFiltrados.map((socio) => (
                  <tr
                    key={socio.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-700">
                      {socio.accionNumber}
                    </td>

                    <td className="px-4 py-3 text-gray-800">
                      {socio.name}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {socio.email || "Sin correo"}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {new Date(socio.createdAt).toLocaleDateString("es-MX")}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          socio.activo
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {socio.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-wrap justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSocioSeleccionado(socio);
                            setModalEdicionAbierto(true);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <Pencil size={16} />
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSocioSeleccionado(socio);
                            setErrorFormulario("");
                            setModalContrasenaAbierto(true);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-amber-700 transition hover:bg-amber-50"
                        >
                          <KeyRound size={16} />
                          Restablecer contraseña
                        </button>

                        <button
                          type="button"
                          disabled={guardando}
                          onClick={() => cambiarEstadoSocio(socio)}
                          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 transition disabled:opacity-50 ${
                            socio.activo
                              ? "text-red-700 hover:bg-red-50"
                              : "text-green-700 hover:bg-green-50"
                          }`}
                        >
                          {socio.activo ? (
                            <>
                              <UserX size={16} />
                              Dar de baja
                            </>
                          ) : (
                            <>
                              <UserCheck size={16} />
                              Reactivar
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Registrar socio
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Ingresa los datos del nuevo socio.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                disabled={guardando}
                className="rounded-lg px-3 py-1 text-xl text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <form onSubmit={registrarSocio} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Número de acción *
                </label>
                <input
                  type="text"
                  required
                  value={formulario.accionNumber}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      accionNumber: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={formulario.name}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      name: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={formulario.email}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      email: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={formulario.password}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      password: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Confirmar contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={formulario.confirmarPassword}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      confirmarPassword: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
                />
              </div>

              {errorFormulario && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {errorFormulario}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  className="rounded-lg border px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                  className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {guardando ? "Registrando..." : "Guardar socio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


{modalEdicionAbierto && socioSeleccionado && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Editar socio
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Modifica la información del socio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalEdicionAbierto(false);
            setSocioSeleccionado(null);
            setErrorFormulario("");
          }}
          className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
        >
          Cerrar
        </button>
      </div>

      <form onSubmit={actualizarSocio} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Número de acción
          </label>
          <input
            name="accionNumber"
            type="text"
            required
            defaultValue={socioSeleccionado.accionNumber}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Nombre completo
          </label>
          <input
            name="name"
            type="text"
            required
            defaultValue={socioSeleccionado.name}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Correo electrónico (opcional)
          </label>
          <input
            name="email"
            type="email"
            defaultValue={socioSeleccionado.email || ""}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
          />
        </div>

        {errorFormulario && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {errorFormulario}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-3">
          <button
            type="button"
            disabled={guardando}
            onClick={() => {
              setModalEdicionAbierto(false);
              setSocioSeleccionado(null);
              setErrorFormulario("");
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {guardando ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}


{modalContrasenaAbierto && socioSeleccionado && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-800">
          Restablecer contraseña
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Asigna una nueva contraseña para:
        </p>
        <p className="font-semibold text-gray-800">
          {socioSeleccionado.name} ({socioSeleccionado.accionNumber})
        </p>
      </div>

      <form onSubmit={restablecerContrasena} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Nueva contraseña
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={nuevaContrasena}
            onChange={(event) => setNuevaContrasena(event.target.value)}
            autoComplete="new-password"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
            placeholder="Mínimo 8 caracteres"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Confirmar nueva contraseña
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={confirmarContrasena}
            onChange={(event) => setConfirmarContrasena(event.target.value)}
            autoComplete="new-password"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-emerald-600"
            placeholder="Repite la nueva contraseña"
          />
        </div>

        {errorFormulario && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {errorFormulario}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-3">
          <button
            type="button"
            disabled={guardando}
            onClick={() => {
              setModalContrasenaAbierto(false);
              setSocioSeleccionado(null);
              setNuevaContrasena("");
              setConfirmarContrasena("");
              setErrorFormulario("");
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {guardando ? "Guardando..." : "Restablecer contraseña"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

    </div>
  );
}
