"use client";

import { supabaseClient } from "@/lib/supabase/client";

import { useState, type ChangeEvent } from "react";

import {

  Images,

  Upload,

  X,

  ImagePlus,

  Trash2,

  FileText,

  Video,

  Music,

} from "lucide-react";

import {

  validarArchivo,

  obtenerTipoArchivo,

  obtenerExtension,

  MAX_FILE_SIZE,

} from "@/lib/galeria/archivos";

interface ArchivoSeleccionado {

  archivo: File;

  previsualizacion: string;

  nombre: string;

  descripcion: string;

}

interface AlbumGaleria {

  id: string;

  nombre: string;

  descripcion: string | null;

  _count: {

    archivos: number;

  };

}

export default function GaleriaPage() {

  const [modalAbierto, setModalAbierto] = useState(false);

  const [archivos, setArchivos] = useState<ArchivoSeleccionado[]>([]);

  const [erroresArchivos, setErroresArchivos] = useState<string[]>([]);

  const [albumes, setAlbumes] = useState<AlbumGaleria[]>([]);

  const [albumSeleccionadoId, setAlbumSeleccionadoId] = useState("");

  const [cargandoAlbumes, setCargandoAlbumes] = useState(false);

  const [crearAlbumAbierto, setCrearAlbumAbierto] = useState(false);

  const [nombreAlbum, setNombreAlbum] = useState("");

  const [descripcionAlbum, setDescripcionAlbum] = useState("");

  const [guardandoAlbum, setGuardandoAlbum] = useState(false);

  const [errorAlbum, setErrorAlbum] = useState("");

  const [subiendo, setSubiendo] = useState(false);

const [progresoSubida, setProgresoSubida] = useState({

  completados: 0,

  total: 0,

});

const [mensajeSubida, setMensajeSubida] = useState("");

  async function abrirModal() {

    setModalAbierto(true);

    setCargandoAlbumes(true);

    setErrorAlbum("");

    try {

      const respuesta = await fetch("/api/admin/galeria/albumes");

      const datos = await respuesta.json();

      if (!respuesta.ok) {

        throw new Error(

          datos.error || "No se pudieron cargar los álbumes."

        );

      }

      setAlbumes(datos);

    } catch (error) {

      setErrorAlbum(

        error instanceof Error

          ? error.message

          : "Error al consultar los álbumes."

      );

    } finally {

      setCargandoAlbumes(false);

    }

  }

  async function guardarAlbum() {

    if (!nombreAlbum.trim()) {

      setErrorAlbum("Escribe el nombre del álbum.");

      return;

    }

    setGuardandoAlbum(true);

    setErrorAlbum("");

    try {

      const respuesta = await fetch("/api/admin/galeria/albumes", {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

        },

        body: JSON.stringify({

          nombre: nombreAlbum,

          descripcion: descripcionAlbum,

        }),

      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {

        throw new Error(datos.error || "No se pudo crear el álbum.");

      }

      setAlbumes((actuales) => [datos, ...actuales]);

      setAlbumSeleccionadoId(datos.id);

      setNombreAlbum("");

      setDescripcionAlbum("");

      setCrearAlbumAbierto(false);

    } catch (error) {

      setErrorAlbum(

        error instanceof Error

          ? error.message

          : "Error al crear el álbum."

      );

    } finally {

      setGuardandoAlbum(false);

    }

  }

  async function subirArchivos() {

  if (archivos.length === 0 || subiendo) return;

  const seleccionados = [...archivos];

  const fallidos: ArchivoSeleccionado[] = [];

  const errores: string[] = [];

  const mimePorExtension: Record<string, string> = {

    jpg: "image/jpeg",

    jpeg: "image/jpeg",

    png: "image/png",

    webp: "image/webp",

    gif: "image/gif",

    mp4: "video/mp4",

    webm: "video/webm",

    mov: "video/quicktime",

    pdf: "application/pdf",

    doc: "application/msword",

    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    xls: "application/vnd.ms-excel",

    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    ppt: "application/vnd.ms-powerpoint",

    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",

    mp3: "audio/mpeg",

    wav: "audio/wav",

    ogg: "audio/ogg",

    m4a: "audio/mp4",

  };

  let exitosos = 0;

  setSubiendo(true);

  setMensajeSubida("");

  setErroresArchivos([]);

  setProgresoSubida({

    completados: 0,

    total: seleccionados.length,

  });

  try {

    for (let indice = 0; indice < seleccionados.length; indice++) {

      const item = seleccionados[indice];

      try {

        const extension = obtenerExtension(item.archivo.name);

        const mimeType =

          item.archivo.type || mimePorExtension[extension] || "";

        if (!mimeType) {

          throw new Error("No se pudo identificar el formato del archivo.");

        }

        // Solicitar autorización para subir el archivo.

        const respuestaFirmar = await fetch(

          "/api/admin/galeria/subidas/firmar",

          {

            method: "POST",

            headers: {

              "Content-Type": "application/json",

            },

            body: JSON.stringify({

              nombreOriginal: item.archivo.name,

              mimeType,

              sizeBytes: item.archivo.size,

              albumId: albumSeleccionadoId || null,

            }),

          }

        );

        const datosFirmar = await respuestaFirmar.json().catch(() => null);

        if (!respuestaFirmar.ok) {

          throw new Error(

            datosFirmar?.error || "No se pudo autorizar la subida."

          );

        }

        if (!datosFirmar?.token || !datosFirmar?.storagePath) {

          throw new Error("El servidor no devolvió los datos de subida.");

        }

        // Subir el archivo directamente a Supabase Storage.

        const { error: errorSubida } = await supabaseClient.storage

          .from("galeria-ccpn")

          .uploadToSignedUrl(

            datosFirmar.storagePath,

            datosFirmar.token,

            item.archivo,

            {

              contentType: mimeType,

            }

          );

        if (errorSubida) {

          throw new Error(errorSubida.message);

        }

        // Registrar los datos del archivo en PostgreSQL.

        const respuestaRegistro = await fetch(

          "/api/admin/galeria/subidas/registrar",

          {

            method: "POST",

            headers: {

              "Content-Type": "application/json",

            },

            body: JSON.stringify({

              storagePath: datosFirmar.storagePath,

              nombre: item.nombre.trim(),

              nombreOriginal: item.archivo.name,

              descripcion: item.descripcion.trim() || null,

              mimeType,

              sizeBytes: item.archivo.size,

              albumId: albumSeleccionadoId || null,

            }),

          }

        );

        const datosRegistro = await respuestaRegistro.json().catch(() => null);

        if (!respuestaRegistro.ok) {

          throw new Error(

            datosRegistro?.error || "No se pudo registrar el archivo."

          );

        }

        if (item.previsualizacion) {

          URL.revokeObjectURL(item.previsualizacion);

        }

        exitosos++;

      } catch (error) {

        fallidos.push(item);

        errores.push(

          `${item.archivo.name}: ${

            error instanceof Error ? error.message : "Error desconocido."

          }`

        );

      } finally {

        setProgresoSubida({

          completados: indice + 1,

          total: seleccionados.length,

        });

      }

    }

    setArchivos(fallidos);

    setErroresArchivos(errores);

    if (exitosos > 0 && albumSeleccionadoId) {

      setAlbumes((actuales) =>

        actuales.map((album) =>

          album.id === albumSeleccionadoId

            ? {

                ...album,

                _count: {

                  archivos: album._count.archivos + exitosos,

                },

              }

            : album

        )

      );

    }

    setMensajeSubida(

      `${exitosos} de ${seleccionados.length} archivo(s) subido(s) correctamente.${

        fallidos.length > 0

          ? ` ${fallidos.length} archivo(s) quedaron pendientes.`

          : ""

      }`

    );

  } finally {

    setSubiendo(false);

  }

}

  function seleccionarArchivos(event: ChangeEvent<HTMLInputElement>) {

    const archivosSeleccionados = Array.from(event.target.files ?? []);

    const archivosValidos: ArchivoSeleccionado[] = [];

    const errores: string[] = [];

    for (const archivo of archivosSeleccionados) {

      const error = validarArchivo(archivo);

      if (error) {

        errores.push(`${archivo.name}: ${error}`);

        continue;

      }

      const tipo = obtenerTipoArchivo(archivo.name);

      const nombre = archivo.name.replace(/\.[^.]+$/, "");

      archivosValidos.push({

        archivo,

        previsualizacion:

          tipo === "IMAGEN" ? URL.createObjectURL(archivo) : "",

        nombre,

        descripcion: "",

      });

    }

    setArchivos((actuales) => [...actuales, ...archivosValidos]);

    setErroresArchivos((actuales) => [...actuales, ...errores]);

    event.target.value = "";

  }

  function actualizarArchivo(

    indice: number,

    campo: "nombre" | "descripcion",

    valor: string

  ) {

    setArchivos((actuales) =>

      actuales.map((item, i) =>

        i === indice ? { ...item, [campo]: valor } : item

      )

    );

  }

  function eliminarArchivo(indice: number) {

    const archivo = archivos[indice];

    if (archivo?.previsualizacion) {

      URL.revokeObjectURL(archivo.previsualizacion);

    }

    setArchivos((actuales) =>

      actuales.filter((_, i) => i !== indice)

    );

  }

  function cerrarModal() {

    if (subiendo) return;

    archivos.forEach((item) => {

      if (item.previsualizacion) {

        URL.revokeObjectURL(item.previsualizacion);

      }

    });

    setArchivos([]);

    setErroresArchivos([]);

    setCrearAlbumAbierto(false);

    setNombreAlbum("");

    setDescripcionAlbum("");

    setErrorAlbum("");

    setModalAbierto(false);

  }

  function obtenerIconoArchivo(tipo: string) {

    switch (tipo) {

      case "VIDEO":

        return <Video size={36} className="text-purple-600" />;

      case "DOCUMENTO":

        return <FileText size={36} className="text-blue-600" />;

      case "AUDIO":

        return <Music size={36} className="text-orange-600" />;

      default:

        return <FileText size={36} className="text-gray-500" />;

    }

  }

  return (

    <div className="p-6">

      <div className="mb-6 flex items-center justify-between">

        <div>

          <h1 className="text-2xl font-bold text-gray-800">

            Galería

          </h1>

          <p className="mt-1 text-sm text-gray-500">

            Administra las fotografías, videos, documentos y audios del Club Campestre.

          </p>

        </div>

        <button

          type="button"

          onClick={abrirModal}

          className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-medium text-white transition hover:bg-emerald-800"

        >

          <Upload size={18} />

          Subir archivos

        </button>

      </div>

      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">

        <Images size={40} className="mx-auto mb-3 text-gray-400" />

        <p className="text-gray-500">

          Todavía no hay archivos en la galería.

        </p>

      </div>

      {modalAbierto && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-5xl rounded-2xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b p-5">

              <div>

                <h2 className="text-xl font-bold text-gray-800">

                  Subir archivos multimedia

                </h2>

                <p className="mt-1 text-sm text-gray-500">

                  Selecciona y personaliza los archivos que deseas agregar a la galería.

                </p>

              </div>

              <button

                type="button"

                onClick={cerrarModal}
                disabled={subiendo}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"

                aria-label="Cerrar modal"

              >

                <X size={22} />

              </button>

            </div>

            <div className="max-h-[70vh] overflow-y-auto p-5">

              {/* Organización por álbumes */}

              <div className="mb-6 rounded-xl border border-gray-200 p-4">

                <div className="mb-3 flex items-center justify-between">

                  <div>

                    <h3 className="font-semibold text-gray-800">

                      Organizar archivos

                    </h3>

                    <p className="text-sm text-gray-500">

                      Selecciona el álbum al que pertenecerán los archivos.

                    </p>

                  </div>

                  <button

                    type="button"

                    onClick={() => {

                      setCrearAlbumAbierto((actual) => !actual);

                      setErrorAlbum("");

                    }}
                    disabled={subiendo}
                    className="text-sm font-medium text-emerald-700 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"

                  >

                    {crearAlbumAbierto ? "Cancelar" : "+ Crear álbum"}

                  </button>

                </div>

                <label

                  htmlFor="albumSeleccionado"

                  className="mb-2 block text-sm font-medium text-gray-700"

                >

                  Álbum

                </label>

                <select

                  id="albumSeleccionado"

                  value={albumSeleccionadoId}

                  onChange={(event) =>

                    setAlbumSeleccionadoId(event.target.value)

                  }

                  disabled={cargandoAlbumes || subiendo}

                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"

                >

                  <option value="">Sin álbum</option>

                  {albumes.map((album) => (

                    <option key={album.id} value={album.id}>

                      {album.nombre} ({album._count.archivos} archivos)

                    </option>

                  ))}

                </select>

                {cargandoAlbumes && (

                  <p className="mt-2 text-xs text-gray-500">

                    Cargando álbumes...

                  </p>

                )}

                {crearAlbumAbierto && (

                  <div className="mt-4 space-y-3 rounded-lg bg-gray-50 p-4">

                    <div>

                      <label

                        htmlFor="nombreAlbum"

                        className="mb-1 block text-sm font-medium text-gray-700"

                      >

                        Nombre del álbum

                      </label>

                      <input

                        id="nombreAlbum"

                        type="text"

                        value={nombreAlbum}

                        onChange={(event) =>

                          setNombreAlbum(event.target.value)

                        }

                        maxLength={100}
                        disabled={subiendo}
                        placeholder="Ej. Eventos del club"

                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"

                      />

                    </div>

                    <div>

                      <label

                        htmlFor="descripcionAlbum"

                        className="mb-1 block text-sm font-medium text-gray-700"

                      >

                        Descripción (opcional)

                      </label>

                      <textarea

                        id="descripcionAlbum"

                        value={descripcionAlbum}

                        onChange={(event) =>

                          setDescripcionAlbum(event.target.value)

                        }

                        maxLength={500}

                        rows={2}
                        disabled={subiendo}
                        placeholder="Describe brevemente el contenido del álbum..."

                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"

                      />

                    </div>

                    <button

                      type="button"

                      onClick={guardarAlbum}

                      disabled={guardandoAlbum || !nombreAlbum.trim() || subiendo}

                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"

                    >

                      {guardandoAlbum ? "Creando..." : "Guardar álbum"}

                    </button>

                  </div>

                )}

                {errorAlbum && (

                  <p className="mt-3 text-sm text-red-600">

                    {errorAlbum}

                  </p>

                )}

              </div>

              {/* Selector de archivos */}

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 p-8 transition hover:bg-emerald-100">

                <ImagePlus size={36} className="mb-3 text-emerald-700" />

                <span className="font-semibold text-emerald-800">

                  Seleccionar archivos

                </span>

                <span className="mt-1 text-sm text-gray-500">

                  Puedes seleccionar varios archivos a la vez.

                </span>

                <span className="mt-2 text-xs text-gray-400">

                  Tamaño máximo: {MAX_FILE_SIZE / 1024 / 1024} MB por archivo

                </span>

                <input

                  type="file"

                  accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp3,.wav,.ogg,.m4a"

                  multiple

                  onChange={seleccionarArchivos}
                  disabled={subiendo}
                  className="hidden"

                />

              </label>

              {erroresArchivos.length > 0 && (

                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">

                  <h3 className="mb-2 font-semibold text-red-700">

                    Archivos con errores

                  </h3>

                  <ul className="space-y-1 text-sm text-red-600">

                    {erroresArchivos.map((error, indice) => (

                      <li key={`${error}-${indice}`}>

                        {error}

                      </li>

                    ))}

                  </ul>

                </div>

              )}

              {archivos.length > 0 && (

                <div className="mt-6">

                  <div className="mb-4 flex items-center justify-between">

                    <h3 className="font-semibold text-gray-700">

                      Archivos seleccionados ({archivos.length})

                    </h3>

                    <span className="text-xs text-gray-400">

                      Personaliza cada archivo

                    </span>

                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                    {archivos.map((item, indice) => {

                      const tipo = obtenerTipoArchivo(item.archivo.name);

                      return (

                        <div

                          key={`${item.archivo.name}-${indice}`}

                          className="overflow-hidden rounded-xl border border-gray-200 bg-white"

                        >

                          <div className="flex items-center gap-4 border-b bg-gray-50 p-3">

                            <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">

                              {tipo === "IMAGEN" && item.previsualizacion ? (

                                <img

                                  src={item.previsualizacion}

                                  alt={item.nombre}

                                  className="h-full w-full object-cover"

                                />

                              ) : (

                                obtenerIconoArchivo(tipo ?? "")

                              )}

                            </div>

                            <div className="min-w-0 flex-1">

                              <p className="truncate text-sm font-medium text-gray-700">

                                {item.archivo.name}

                              </p>

                              <p className="mt-1 text-xs text-gray-400">

                                {tipo} · {(item.archivo.size / (1024 * 1024)).toFixed(2)} MB

                              </p>

                            </div>

                            <button

                              type="button"

                              onClick={() => eliminarArchivo(indice)}
                              disabled={subiendo}
                              className="shrink-0 rounded-lg p-2 text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"

                              aria-label={`Eliminar ${item.archivo.name}`}

                              title="Eliminar archivo"

                            >

                              <Trash2 size={18} />

                            </button>

                          </div>

                          <div className="space-y-3 p-4">

                            <div>

                              <label

                                htmlFor={`nombre-${indice}`}

                                className="mb-1 block text-sm font-medium text-gray-700"

                              >

                                Nombre

                              </label>

                              <input

                                id={`nombre-${indice}`}

                                type="text"

                                value={item.nombre}

                                onChange={(event) =>

                                  actualizarArchivo(

                                    indice,

                                    "nombre",

                                    event.target.value

                                  )

                                }

                                maxLength={150}
                                disabled={subiendo}
                                placeholder="Nombre del archivo"

                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"

                              />

                            </div>

                            <div>

                              <label

                                htmlFor={`descripcion-${indice}`}

                                className="mb-1 block text-sm font-medium text-gray-700"

                              >

                                Descripción

                                <span className="ml-1 font-normal text-gray-400">

                                  (opcional)

                                </span>

                              </label>

                              <textarea

                                id={`descripcion-${indice}`}

                                value={item.descripcion}

                                onChange={(event) =>

                                  actualizarArchivo(

                                    indice,

                                    "descripcion",

                                    event.target.value

                                  )

                                }

                                maxLength={500}

                                rows={2}
                                disabled={subiendo}
                                placeholder="Agrega una breve descripción..."

                                className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"

                              />

                            </div>

                          </div>

                        </div>

                      );

                    })}

                  </div>

                </div>

              )}

              {archivos.length === 0 && (

                <p className="mt-5 text-center text-sm text-gray-400">

                  No has seleccionado archivos todavía.

                </p>

              )}

              {subiendo && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-emerald-800">
                      Subiendo archivos...
                    </span>
                    <span className="text-emerald-700">
                      {progresoSubida.completados} de {progresoSubida.total}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{
                        width: `${
                          progresoSubida.total > 0
                            ? (progresoSubida.completados / progresoSubida.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {mensajeSubida && (
                <p className="mt-4 text-sm font-medium text-emerald-700">
                  {mensajeSubida}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t p-5">

              <button

                type="button"

                onClick={cerrarModal}
                disabled={subiendo}
                className="rounded-xl border border-gray-300 px-5 py-2.5 font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"

              >

                Cancelar

              </button>

              <button

                type="button"

                disabled={

                  archivos.length === 0 ||

                  archivos.some((item) => !item.nombre.trim()) ||
                  subiendo
                }
                onClick={subirArchivos}
                className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload size={17} />
                {subiendo ? "Subiendo archivos..." : "Subir archivos"}

              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  );

}
