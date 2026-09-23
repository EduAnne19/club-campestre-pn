"use client";

import { useEffect, useState } from "react";

type Bloqueo = {
  id: string;
  fecha: string;
  area: "SALON" | "PALAPA";
  motivo?: string;
};

export default function BloqueosPage() {
  const [bloqueos, setBloqueos] =
    useState<Bloqueo[]>([]);

  const [fecha, setFecha] =
    useState("");

  const [area, setArea] =
    useState("PALAPA");

  const [motivo, setMotivo] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  /* ------------------------------------
     cargar bloqueos
  ------------------------------------ */

  const fetchBloqueos =
    async () => {
      try {
        const res = await fetch(
          "/api/admin/bloqueos"
        );

        const data =
          await res.json();

        setBloqueos(data);
      } catch (error) {
        console.error(error);
      }
    };

  useEffect(() => {
    fetchBloqueos();
  }, []);

  /* ------------------------------------
     crear bloqueo
  ------------------------------------ */

  const crearBloqueo =
    async () => {
      try {
        setLoading(true);

        const res = await fetch(
          "/api/admin/bloqueos",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              fecha,
              area,
              motivo,
            }),
          }
        );

        const data =
          await res.json();

        if (!res.ok) {
          alert(
            data.error ||
              "Error al crear bloqueo"
          );

          return;
        }

        setFecha("");
        setMotivo("");

        fetchBloqueos();
      } catch (error) {
        console.error(error);

        alert("Error");
      } finally {
        setLoading(false);
      }
    };

  /* ------------------------------------
     eliminar bloqueo
  ------------------------------------ */

  const eliminarBloqueo =
    async (id: string) => {
      const confirmar = confirm(
        "¿Eliminar bloqueo?"
      );

      if (!confirmar) return;

      try {
        const res = await fetch(
          `/api/admin/bloqueos?id=${id}`,
          {
            method: "DELETE",
          }
        );

        if (!res.ok) {
          alert(
            "Error al eliminar"
          );

          return;
        }

        fetchBloqueos();
      } catch (error) {
        console.error(error);
      }
    };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">
        Bloqueos de Reservas
      </h1>

      {/* FORM */}

      <div className="bg-white p-4 rounded-xl shadow space-y-4 max-w-xl">
        <div>
          <label className="block mb-1 font-medium">
            Fecha
          </label>

          <input
            type="date"
            value={fecha}
            onChange={(e) =>
              setFecha(
                e.target.value
              )
            }
            className="w-full border rounded-lg p-2"
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">
            Área
          </label>

          <select
            value={area}
            onChange={(e) =>
              setArea(
                e.target.value
              )
            }
            className="w-full border rounded-lg p-2"
          >
            <option value="PALAPA">
              PALAPA
            </option>

            <option value="SALON">
              SALON
            </option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-medium">
            Motivo
          </label>

          <textarea
            value={motivo}
            onChange={(e) =>
              setMotivo(
                e.target.value
              )
            }
            className="w-full border rounded-lg p-2"
            rows={3}
          />
        </div>

        <button
          onClick={crearBloqueo}
          disabled={loading}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
        >
          {loading
            ? "Guardando..."
            : "Bloquear Fecha"}
        </button>
      </div>

      {/* LISTA */}

      <div className="space-y-3">
        {bloqueos.map(
          (bloqueo) => (
            <div
              key={bloqueo.id}
              className="bg-white rounded-xl shadow p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold">
                  {bloqueo.area}
                </p>

                <p className="text-sm text-gray-600">
                  {new Date(
                    bloqueo.fecha
                  ).toLocaleDateString()}
                </p>

                {bloqueo.motivo && (
                  <p className="text-sm mt-1">
                    {
                      bloqueo.motivo
                    }
                  </p>
                )}
              </div>

              <button
                onClick={() =>
                  eliminarBloqueo(
                    bloqueo.id
                  )
                }
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg"
              >
                Eliminar
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}