
"use client";

import { supabaseClient } from "@/lib/supabase/client";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import {
  Images,
  Upload,
  X,
  ImagePlus,
  Trash2,
  FileText,
  Video,
  Music,
  Search,
  RefreshCw,
  FolderOpen,
  Download,
  Pencil,
  Eye,
  EyeOff,
  ArrowLeft,
  Play,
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

interface PrevisualizacionAlbum {
  id: string;
  nombre: string;
  tipo: string;
  estado: string;
  url: string | null;
}

interface AlbumGaleria {
  id: string;
  nombre: string;
  descripcion: string | null;
  createdAt: string;
  _count: { archivos: number };
  previsualizaciones: PrevisualizacionAlbum[];
}

interface ArchivoGaleria {
  id: string;
  nombre: string;
  nombreOriginal: string;
  descripcion: string | null;
  tipo: string;
  mimeType: string;
  extension: string;
  sizeBytes: string;
  estado: string;
  createdAt: string;
  album: { id: string; nombre: string } | null;
  url: string | null;
}

const MIME_POR_EXTENSION: Record<string, string> = {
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

function formatearTamano(bytes: string | number): string {
  const cantidad = Number(bytes);

  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    return "Tamaño desconocido";
  }

  if (cantidad < 1024 * 1024) {
    return `${(cantidad / 1024).toFixed(1)} KB`;
  }

  return `${(cantidad / (1024 * 1024)).toFixed(2)} MB`;
}

function formatearFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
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

  const [mostrandoPapelera, setMostrandoPapelera] = useState(false);
const [albumesPapelera, setAlbumesPapelera] = useState<AlbumGaleria[]>([]);
const [cargandoPapelera, setCargandoPapelera] = useState(false);

  const [subiendo, setSubiendo] = useState(false);
  const [progresoSubida, setProgresoSubida] = useState({
    completados: 0,
    total: 0,
  });
  const [mensajeSubida, setMensajeSubida] = useState("");

  const [archivosGaleria, setArchivosGaleria] = useState<ArchivoGaleria[]>([]);
  const [cargandoGaleria, setCargandoGaleria] = useState(false);
  const [errorGaleria, setErrorGaleria] = useState("");
  const [hayMas, setHayMas] = useState(false);
  const [pagina, setPagina] = useState(1);

  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [filtroAlbum, setFiltroAlbum] = useState("TODOS");
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
const [procesandoLote, setProcesandoLote] = useState(false);
const [albumDestinoLote, setAlbumDestinoLote] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAlbum, setBusquedaAlbum] = useState("");
  const [vistaAlbumId, setVistaAlbumId] = useState<string | null>(null);

  const [archivoAbierto, setArchivoAbierto] =
    useState<ArchivoGaleria | null>(null);

  const [archivoEditando, setArchivoEditando] =
    useState<ArchivoGaleria | null>(null);
  const [nombreEdicion, setNombreEdicion] = useState("");
  const [descripcionEdicion, setDescripcionEdicion] = useState("");
  const [albumEdicion, setAlbumEdicion] = useState("");
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState("");

  const albumActual = albumes.find((album) => album.id === vistaAlbumId);
  const mostrandoResultados = Boolean(busqueda.trim() || vistaAlbumId);
  const totalArchivos = albumes.reduce(
    (total, album) => total + album._count.archivos,
    0
  );

  const albumesFiltrados = albumes.filter((album) =>
    album.nombre.toLowerCase().includes(busquedaAlbum.trim().toLowerCase())
  );

  const cargarAlbumes = useCallback(async (): Promise<AlbumGaleria[]> => {
    try {
      setCargandoAlbumes(true);

      const respuesta = await fetch("/api/admin/galeria/albumes", {
        cache: "no-store",
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !Array.isArray(datos)) {
        throw new Error(datos.error || "No se pudieron cargar los álbumes.");
      }

      setAlbumes(datos);
      return datos as AlbumGaleria[];
    } catch (error) {
      console.error("Error al cargar álbumes:", error);
      return [];
    } finally {
      setCargandoAlbumes(false);
    }
  }, []);

  const cargarPapelera = useCallback(async () => {
  try {
    setCargandoPapelera(true);

    const respuesta = await fetch(
      "/api/admin/galeria/albumes?papelera=1",
      { cache: "no-store" }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok || !Array.isArray(datos)) {
      throw new Error(datos.error || "No se pudo cargar la papelera.");
    }

    setAlbumesPapelera(datos);
  } catch (error) {
    console.error("Error al cargar papelera:", error);
    alert(
      error instanceof Error
        ? error.message
        : "No se pudo cargar la papelera."
    );
  } finally {
    setCargandoPapelera(false);
  }
}, []);

async function restaurarAlbum(id: string) {
  if (!window.confirm("¿Deseas restaurar este álbum?")) return;

  try {
    const respuesta = await fetch(`/api/admin/galeria/albumes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore" }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos.error || "No se pudo restaurar el álbum.");
    }

    await Promise.all([cargarPapelera(), cargarAlbumes()]);

    alert("Álbum restaurado correctamente.");
  } catch (error) {
    alert(
      error instanceof Error ? error.message : "Error al restaurar el álbum."
    );
  }
}

async function eliminarAlbumDefinitivamente(id: string, nombre: string) {
  if (
    !window.confirm(
      `¿Eliminar definitivamente el álbum "${nombre}" y todos sus archivos?\n\nEsta acción no se puede deshacer.`
    )
  ) {
    return;
  }

  try {
    const respuesta = await fetch(`/api/admin/galeria/albumes/${id}`, {
      method: "DELETE",
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos.error || "No se pudo eliminar el álbum.");
    }

    await cargarPapelera();

    alert("Álbum y sus archivos eliminados definitivamente.");
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Error al eliminar el álbum."
    );
  }
}
  const cargarArchivosGaleria = useCallback(
    async (opciones?: {
      albumId?: string | null;
      q?: string;
      tipo?: string;
      pagina?: number;
      agregar?: boolean;
    }) => {
      const albumId = opciones?.q?.trim()
        ? null
        : opciones?.albumId ?? null;
      const q = opciones?.q?.trim() ?? "";
      const tipo = opciones?.tipo ?? "TODOS";
      const paginaSolicitada = opciones?.pagina ?? 1;
      const agregar = opciones?.agregar ?? false;

      if (!albumId && !q) {
        setArchivosGaleria([]);
        setHayMas(false);
        setPagina(1);
        setErrorGaleria("");
        return;
      }

      try {
        setCargandoGaleria(true);
        setErrorGaleria("");

        const parametros = new URLSearchParams();
        if (albumId) parametros.set("albumId", albumId);
        if (q) parametros.set("q", q);
        if (tipo !== "TODOS") parametros.set("tipo", tipo);
        parametros.set("page", String(paginaSolicitada));
        parametros.set("limit", "40");

        const respuesta = await fetch(
          `/api/admin/galeria/archivos?${parametros.toString()}`,
          { cache: "no-store" }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(datos.error || "No se pudieron cargar los archivos.");
        }

        setArchivosGaleria((actuales) =>
          agregar
            ? [...actuales, ...(datos.archivos ?? [])]
            : datos.archivos ?? []
        );

        setHayMas(Boolean(datos.hayMas));
        setPagina(paginaSolicitada);
      } catch (error) {
        setErrorGaleria(
          error instanceof Error
            ? error.message
            : "Error al cargar la galería."
        );
      } finally {
        setCargandoGaleria(false);
      }
    },
    []
  );

  useEffect(() => {
    void cargarAlbumes();
  }, [cargarAlbumes]);

  // La búsqueda se ejecuta después de una breve pausa al escribir.
  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      void cargarArchivosGaleria({
        albumId: vistaAlbumId,
        q: busqueda,
        tipo: filtroTipo,
      });
    }, busqueda.trim() ? 350 : 0);

    return () => window.clearTimeout(temporizador);
  }, [busqueda, vistaAlbumId, filtroTipo, cargarArchivosGaleria]);

  async function actualizarContenido() {
    await Promise.all([
      cargarAlbumes(),
      cargarArchivosGaleria({
        albumId: vistaAlbumId,
        q: busqueda,
        tipo: filtroTipo,
      }),
    ]);
  }

  async function abrirEdicion(archivo: ArchivoGaleria) {
    setErrorEdicion("");
    await cargarAlbumes();

    setArchivoEditando(archivo);
    setNombreEdicion(archivo.nombre);
    setDescripcionEdicion(archivo.descripcion ?? "");
    setAlbumEdicion(archivo.album?.id ?? "");
  }

  async function guardarEdicion() {
    if (!archivoEditando || !nombreEdicion.trim() || guardandoEdicion) {
      return;
    }

    setGuardandoEdicion(true);
    setErrorEdicion("");

    try {
      const respuesta = await fetch(
        `/api/admin/galeria/archivos/${archivoEditando.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: nombreEdicion.trim(),
            descripcion: descripcionEdicion.trim() || null,
            albumId: albumEdicion || null,
          }),
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || "No se pudo actualizar el archivo.");
      }

      setArchivoEditando(null);
      await actualizarContenido();
    } catch (error) {
      setErrorEdicion(
        error instanceof Error ? error.message : "Error al guardar los cambios."
      );
    } finally {
      setGuardandoEdicion(false);
    }
  }

  async function cambiarEstadoArchivo(archivo: ArchivoGaleria) {
    const nuevoEstado =
      archivo.estado === "PUBLICADO" ? "OCULTO" : "PUBLICADO";

    const confirmar = window.confirm(
      nuevoEstado === "OCULTO"
        ? `¿Deseas ocultar "${archivo.nombre}"?`
        : `¿Deseas volver a publicar "${archivo.nombre}"?`
    );

    if (!confirmar) return;

    try {
      const respuesta = await fetch(
        `/api/admin/galeria/archivos/${archivo.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estado: nuevoEstado }),
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || "No se pudo cambiar el estado.");
      }

      await actualizarContenido();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Error al cambiar el estado del archivo."
      );
    }
  }

  async function eliminarArchivoGaleria(archivo: ArchivoGaleria) {
    const confirmar = window.confirm(
      `¿Eliminar definitivamente "${archivo.nombre}"?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmar) return;

    try {
      const respuesta = await fetch(
        `/api/admin/galeria/archivos/${archivo.id}`,
        { method: "DELETE" }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || "No se pudo eliminar el archivo.");
      }

      if (archivoAbierto?.id === archivo.id) {
        setArchivoAbierto(null);
      }

      await actualizarContenido();
      window.alert("Archivo eliminado correctamente.");
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Error al eliminar el archivo."
      );
    }
  }

  function seleccionarAlbum(id: string) {
    setVistaAlbumId(id);
    setBusqueda("");
    setFiltroTipo("TODOS");
  }

  function volverAAlbumes() {
    setVistaAlbumId(null);
    setBusqueda("");
    setFiltroTipo("TODOS");
    setArchivosGaleria([]);
  }

  async function abrirModal() {
    setModalAbierto(true);
    setErrorAlbum("");
    setMensajeSubida("");

    const datos = await cargarAlbumes();

    if (
      datos.length > 0 &&
      !datos.some((album) => album.id === albumSeleccionadoId)
    ) {
      setAlbumSeleccionadoId(datos[0].id);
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreAlbum,
          descripcion: descripcionAlbum,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.error || "No se pudo crear el álbum.");
      }

      const albumesActualizados = await cargarAlbumes();
      const albumCreado = albumesActualizados.find(
        (album) => album.id === datos.id
      );

      setAlbumSeleccionadoId(albumCreado?.id ?? datos.id);
      setNombreAlbum("");
      setDescripcionAlbum("");
      setCrearAlbumAbierto(false);
    } catch (error) {
      setErrorAlbum(
        error instanceof Error ? error.message : "Error al crear el álbum."
      );
    } finally {
      setGuardandoAlbum(false);
    }
  }

  async function subirArchivos() {
    if (
      archivos.length === 0 ||
      !albumSeleccionadoId ||
      archivos.some((item) => !item.nombre.trim()) ||
      subiendo
    ) {
      return;
    }

    const seleccionados = [...archivos];
    const fallidos: ArchivoSeleccionado[] = [];
    const errores: string[] = [];
    let exitosos = 0;

    setSubiendo(true);
    setMensajeSubida("");
    setErroresArchivos([]);
    setProgresoSubida({ completados: 0, total: seleccionados.length });

    try {
      for (let indice = 0; indice < seleccionados.length; indice++) {
        const item = seleccionados[indice];

        try {
          const extension = obtenerExtension(item.archivo.name);
          const mimeType =
            item.archivo.type || MIME_POR_EXTENSION[extension] || "";

          if (!mimeType) {
            throw new Error("No se pudo identificar el formato del archivo.");
          }

          const respuestaFirmar = await fetch(
            "/api/admin/galeria/subidas/firmar",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                nombreOriginal: item.archivo.name,
                mimeType,
                sizeBytes: item.archivo.size,
                albumId: albumSeleccionadoId,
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

          const { error: errorSubida } = await supabaseClient.storage
            .from("galeria-ccpn")
            .uploadToSignedUrl(
              datosFirmar.storagePath,
              datosFirmar.token,
              item.archivo,
              { contentType: mimeType }
            );

          if (errorSubida) {
            throw new Error(errorSubida.message);
          }

          const respuestaRegistro = await fetch(
            "/api/admin/galeria/subidas/registrar",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                storagePath: datosFirmar.storagePath,
                nombre: item.nombre.trim(),
                nombreOriginal: item.archivo.name,
                descripcion: item.descripcion.trim() || null,
                mimeType,
                sizeBytes: item.archivo.size,
                albumId: albumSeleccionadoId,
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
      setMensajeSubida(
        `${exitosos} de ${seleccionados.length} archivo(s) subido(s) correctamente.${
          fallidos.length > 0
            ? ` ${fallidos.length} archivo(s) quedaron pendientes.`
            : ""
        }`
      );

      if (exitosos > 0) {
        await actualizarContenido();
      }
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

      archivosValidos.push({
        archivo,
        previsualizacion:
          tipo === "IMAGEN" ? URL.createObjectURL(archivo) : "",
        nombre: archivo.name.replace(/\.[^.]+$/, ""),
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

    setArchivos((actuales) => actuales.filter((_, i) => i !== indice));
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
    setAlbumSeleccionadoId("");
    setCrearAlbumAbierto(false);
    setNombreAlbum("");
    setDescripcionAlbum("");
    setErrorAlbum("");
    setMensajeSubida("");
    setModalAbierto(false);
  }

  function obtenerIconoArchivo(tipo: string) {
    switch (tipo) {
      case "VIDEO":
        return <Video size={30} className="text-purple-600" />;
      case "DOCUMENTO":
        return <FileText size={30} className="text-blue-600" />;
      case "AUDIO":
        return <Music size={30} className="text-orange-600" />;
      default:
        return <FileText size={30} className="text-gray-500" />;
    }
  }

  function alternarSeleccion(id: string) {
  setSeleccionados((actuales) =>
    actuales.includes(id)
      ? actuales.filter((seleccionado) => seleccionado !== id)
      : [...actuales, id]
  );
}

function alternarTodos() {
  const idsVisibles = archivosGaleria.map((archivo) => archivo.id);

  const todosSeleccionados =
    idsVisibles.length > 0 &&
    idsVisibles.every((id) => seleccionados.includes(id));

  setSeleccionados((actuales) =>
    todosSeleccionados
      ? actuales.filter((id) => !idsVisibles.includes(id))
      : Array.from(new Set([...actuales, ...idsVisibles]))
  );
}

async function actualizarSeleccionados(
  action: "estado",
  estado: "PUBLICADO" | "OCULTO"
) {
  if (seleccionados.length === 0 || procesandoLote) return;

  setProcesandoLote(true);

  try {
    const respuesta = await fetch("/api/admin/galeria/archivos/lote", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ids: seleccionados,
        action,
        estado,
      }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos.error || "No se pudieron actualizar los archivos.");
    }

    alert(`${datos.actualizados} archivo(s) actualizados correctamente.`);
    setSeleccionados([]);
    await cargarArchivosGaleria();
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al actualizar los archivos."
    );
  } finally {
    setProcesandoLote(false);
  }
}
async function moverSeleccionados() {
  if (
    seleccionados.length === 0 ||
    !albumDestinoLote ||
    procesandoLote
  ) {
    return;
  }

  const albumDestino = albumes.find(
    (album) => album.id === albumDestinoLote
  );

  if (!albumDestino) {
    alert("Selecciona un álbum válido.");
    return;
  }

  if (
    !window.confirm(
      `¿Mover ${seleccionados.length} archivo(s) al álbum "${albumDestino.nombre}"?`
    )
  ) {
    return;
  }

  setProcesandoLote(true);

  try {
    const respuesta = await fetch("/api/admin/galeria/archivos/lote", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ids: seleccionados,
        action: "mover",
        albumId: albumDestinoLote,
      }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        datos.error || "No se pudieron mover los archivos."
      );
    }

    alert(`${datos.actualizados} archivo(s) movidos correctamente.`);

    setSeleccionados([]);
    setAlbumDestinoLote("");

    await actualizarContenido();
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al mover los archivos."
    );
  } finally {
    setProcesandoLote(false);
  }
}

async function eliminarSeleccionados() {
  if (seleccionados.length === 0 || procesandoLote) return;

  const cantidad = seleccionados.length;

  const confirmar = window.confirm(
    `¿Estás seguro de eliminar definitivamente ${cantidad} archivo(s)?\n\n` +
      "También se eliminarán de Supabase Storage.\n" +
      "Esta acción no se puede deshacer."
  );

  if (!confirmar) return;

  setProcesandoLote(true);

  try {
    const respuesta = await fetch("/api/admin/galeria/archivos/lote", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ids: seleccionados,
      }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        datos.error || "No se pudieron eliminar los archivos."
      );
    }

    alert(`${datos.eliminados} archivo(s) eliminados definitivamente.`);

    setSeleccionados([]);
    setAlbumDestinoLote("");

    await actualizarContenido();
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Ocurrió un error al eliminar los archivos."
    );
  } finally {
    setProcesandoLote(false);
  }
}

  function renderizarPrevisualizacion(
    archivo: ArchivoGaleria,
    grande = false
  ) {
    if (!archivo.url) {
      return obtenerIconoArchivo(archivo.tipo);
    }

    if (archivo.tipo === "IMAGEN") {
      return (
        <img
          src={archivo.url}
          alt={archivo.nombre}
          className="h-full w-full object-contain"
        />
      );
    }

    if (archivo.tipo === "VIDEO") {
      return (
        <video
          src={archivo.url}
          controls={grande}
          muted={!grande}
          playsInline
          preload="metadata"
          onMouseEnter={(event) => {
            if (!grande) void event.currentTarget.play().catch(() => {});
          }}
          onMouseLeave={(event) => {
            if (!grande) {
              event.currentTarget.pause();
              event.currentTarget.currentTime = 0;
            }
          }}
          className={
            grande
              ? "max-h-[70vh] max-w-full"
              : "h-full w-full object-cover"
          }
        />
      );
    }

    if (archivo.tipo === "AUDIO") {
      return grande ? (
        <div className="w-full max-w-xl p-8">
          <Music size={54} className="mx-auto mb-5 text-orange-500" />
          <audio src={archivo.url} controls className="w-full" />
        </div>
      ) : (
        <Music size={34} className="text-orange-500" />
      );
    }

    if (archivo.extension.toLowerCase() === "pdf" && grande) {
      return (
        <iframe
          src={archivo.url}
          title={archivo.nombre}
          className="h-[70vh] w-full"
        />
      );
    }

    return obtenerIconoArchivo(archivo.tipo);
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Galería</h1>
          <p className="mt-1 text-sm text-gray-500">
            Administra las fotografías, videos, documentos y audios del Club
            Campestre.
          </p>
        </div>

<button
  type="button"
  onClick={() => {
    setMostrandoPapelera(true);
    void cargarPapelera();
  }}
  className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 font-medium text-gray-700 transition hover:bg-gray-50"
>
  <Trash2 size={18} />
  Papelera
</button>

<button
  type="button"
  onClick={() => void abrirModal()}
  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-medium text-white transition hover:bg-emerald-800"
>
  <Upload size={18} />
  Subir archivos
</button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Archivos registrados</p>
          <p className="mt-1 text-2xl font-bold text-gray-800">
            {totalArchivos}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">Álbumes</p>
          <p className="mt-1 text-2xl font-bold text-gray-800">
            {albumes.length}
          </p>
        </div>
      </div>

      <section>
        {mostrandoPapelera ? (
  <div>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-gray-800">
          Papelera de álbumes
        </h2>
        <p className="text-sm text-gray-500">
          Los álbumes permanecen aquí hasta que los restaures o elimines definitivamente.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setMostrandoPapelera(false)}
        className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        <ArrowLeft size={15} className="mr-1 inline" />
        Volver a álbumes
      </button>
    </div>

    {cargandoPapelera ? (
      <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
        Cargando papelera...
      </div>
    ) : albumesPapelera.length === 0 ? (
      <div className="rounded-xl border border-dashed bg-white p-10 text-center">
        <Trash2 size={36} className="mx-auto mb-3 text-gray-400" />
        <p className="text-sm text-gray-500">
          La papelera está vacía.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {albumesPapelera.map((album) => (
          <article
            key={album.id}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="mb-3 flex items-center gap-2">
              <FolderOpen size={20} className="text-gray-500" />
              <h3 className="truncate font-semibold text-gray-800">
                {album.nombre}
              </h3>
            </div>

            {album.descripcion && (
              <p className="mb-3 line-clamp-2 text-xs text-gray-500">
                {album.descripcion}
              </p>
            )}

            <p className="mb-4 text-xs text-gray-500">
              {album._count.archivos} archivo(s) conservados
            </p>

            <button
              type="button"
              onClick={() => void restaurarAlbum(album.id)}
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
            >
              <RefreshCw size={15} />
              Restaurar álbum
            </button>

            <button
              type="button"
              onClick={() =>
                void eliminarAlbumDefinitivamente(album.id, album.nombre)
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-600 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 size={15} />
              Eliminar definitivamente
            </button>
          </article>
        ))}
      </div>
    )}
  </div>
) : (
  <>
    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-bold text-gray-800">
          {vistaAlbumId
            ? albumActual?.nombre ?? "Contenido del álbum"
            : busqueda.trim()
              ? "Resultados de búsqueda"
              : "Álbumes"}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {vistaAlbumId
            ? "Archivos que pertenecen a este álbum."
            : busqueda.trim()
              ? "Resultados encontrados en todos los álbumes."
              : "Selecciona un álbum para consultar su contenido."}
        </p>
      </div>

      {vistaAlbumId && (
        <button
          type="button"
          onClick={volverAAlbumes}
          className="flex items-center gap-2 self-start rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft size={16} />
          Ver todos los álbumes
        </button>
      )}
    </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar archivos en toda la galería..."
              className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <select
            value={filtroTipo}
            onChange={(event) => setFiltroTipo(event.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm"
          >
            <option value="TODOS">Todos los tipos</option>
            <option value="IMAGEN">Imágenes</option>
            <option value="VIDEO">Videos</option>
            <option value="DOCUMENTO">Documentos</option>
            <option value="AUDIO">Audio</option>
          </select>

          <button
            type="button"
            onClick={() => void actualizarContenido()}
            disabled={cargandoGaleria}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={cargandoGaleria ? "animate-spin" : ""}
            />
            Actualizar
          </button>
        </div>

        {!vistaAlbumId && !busqueda.trim() && (
          <>
            <div className="relative mb-4">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={busquedaAlbum}
                onChange={(event) => setBusquedaAlbum(event.target.value)}
                placeholder="Filtrar álbumes por nombre..."
                className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            {cargandoAlbumes && albumes.length === 0 ? (
              <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
                Cargando álbumes...
              </div>
            ) : albumesFiltrados.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {albumesFiltrados.map((album) => (
                  <article
                    key={album.id}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-emerald-400 hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => seleccionarAlbum(album.id)}
                      className="block w-full p-4 text-left"
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <FolderOpen size={20} className="text-emerald-700" />
                        <h3 className="truncate font-semibold text-gray-800">
                          {album.nombre}
                        </h3>
                      </div>

                      {album.descripcion && (
                        <p className="mb-3 line-clamp-2 text-xs text-gray-500">
                          {album.descripcion}
                        </p>
                      )}
                    </button>

                    <div className="px-4 pb-3">
                      {album.previsualizaciones.length > 0 ? (
                        <div className="flex snap-x gap-2 overflow-x-auto pb-2">
                          {album.previsualizaciones.map((preview) => (
                            <div
                              key={preview.id}
                              className="relative h-24 w-28 shrink-0 snap-start overflow-hidden rounded-lg bg-gray-100"
                              title={preview.nombre}
                            >
                              {preview.url && preview.tipo === "IMAGEN" ? (
                                <img
                                  src={preview.url}
                                  alt={preview.nombre}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : preview.url && preview.tipo === "VIDEO" ? (
                                <video
                                  src={preview.url}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  onMouseEnter={(event) =>
                                    void event.currentTarget.play().catch(() => {})
                                  }
                                  onMouseLeave={(event) => {
                                    event.currentTarget.pause();
                                    event.currentTarget.currentTime = 0;
                                  }}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center">
                                  {obtenerIconoArchivo(preview.tipo)}
                                </div>
                              )}

                              {preview.tipo === "VIDEO" && (
                                <span className="absolute bottom-1 right-1 rounded-full bg-black/60 p-1 text-white">
                                  <Play size={11} />
                                </span>
                              )}

                              {preview.estado === "OCULTO" && (
                                <span className="absolute left-1 top-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] text-white">
                                  Oculto
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex h-24 items-center justify-center rounded-lg bg-gray-50 text-xs text-gray-400">
                          Sin archivos todavía
                        </div>
                      )}

<div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-gray-500">
  <span>{album._count.archivos} archivo(s)</span>

  <div className="flex items-center gap-3">
    <button
      type="button"
      onClick={() => seleccionarAlbum(album.id)}
      className="font-medium text-emerald-700 hover:underline"
    >
      Abrir álbum →
    </button>

    <button
      type="button"
      onClick={async () => {
        const confirmar = window.confirm(
          `¿Mandar el álbum "${album.nombre}" a la papelera? Sus archivos se conservarán.`
        );

        if (!confirmar) return;

        try {
          const respuesta = await fetch(
            `/api/admin/galeria/albumes/${album.id}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ action: "trash" }),
            }
          );

          const datos = await respuesta.json();

          if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudo eliminar el álbum.");
          }

          alert("Álbum enviado a la papelera.");
          window.location.reload();
        } catch (error) {
          alert(
            error instanceof Error
              ? error.message
              : "Ocurrió un error al eliminar el álbum."
          );
        }
      }}
      className="font-medium text-red-600 hover:underline"
    >
      <span className="inline-flex items-center gap-1">
        <Trash2 size={14} />
        Mandar a papelera
      </span>
    </button>
  </div>
</div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                <FolderOpen
                  size={36}
                  className="mx-auto mb-2 text-gray-400"
                />
                <p className="text-sm text-gray-500">
                  {albumes.length === 0
                    ? "Todavía no hay álbumes creados."
                    : "No se encontraron álbumes con ese nombre."}
                </p>
              </div>
            )}
          </>
        )}

        {mostrandoResultados && (
          <>
            {cargandoGaleria && archivosGaleria.length === 0 ? (
              <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">
                Cargando archivos...
              </div>
            ) : errorGaleria ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-red-600">
                <p>{errorGaleria}</p>
                <button
                  type="button"
                  onClick={() => void actualizarContenido()}
                  className="mt-3 font-medium underline"
                >
                  Intentar nuevamente
                </button>
              </div>
            ) : archivosGaleria.length === 0 && !cargandoGaleria ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <Images size={40} className="mx-auto mb-3 text-gray-400" />
                <p className="text-gray-500">
                  {busqueda.trim()
                    ? "No se encontraron archivos con esa búsqueda."
                    : "Este álbum todavía no tiene archivos."}
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between text-sm text-gray-500">
                  <span>
                    {archivosGaleria.length} archivo(s) cargado(s)
                  </span>
                  {hayMas && <span>Hay más resultados disponibles.</span>}
                </div>
<div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4">
  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
    <input
      type="checkbox"
      checked={
        archivosGaleria.length > 0 &&
        archivosGaleria.every((archivo) =>
          seleccionados.includes(archivo.id)
        )
      }
      onChange={() => {
        const todosSeleccionados = archivosGaleria.every((archivo) =>
          seleccionados.includes(archivo.id)
        );

        setSeleccionados((actuales) =>
          todosSeleccionados
            ? actuales.filter(
                (id) => !archivosGaleria.some((archivo) => archivo.id === id)
              )
            : Array.from(
                new Set([
                  ...actuales,
                  ...archivosGaleria.map((archivo) => archivo.id),
                ])
              )
        );
      }}
      disabled={procesandoLote}
      className="h-4 w-4 rounded border-gray-300 text-emerald-700"
    />
    Seleccionar todos los visibles
  </label>

  <span className="text-sm text-gray-500">
    {seleccionados.length} seleccionado(s)
  </span>

  <div className="ml-auto flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() => void actualizarSeleccionados("estado", "PUBLICADO")}
      disabled={seleccionados.length === 0 || procesandoLote}
      className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-40"
    >
      Publicar
    </button>

    <button
      type="button"
      onClick={() => void actualizarSeleccionados("estado", "OCULTO")}
      disabled={seleccionados.length === 0 || procesandoLote}
      className="rounded-lg bg-gray-700 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-40"
    >
      Ocultar
    </button>
<select
  value={albumDestinoLote}
  onChange={(event) => setAlbumDestinoLote(event.target.value)}
  disabled={seleccionados.length === 0 || procesandoLote}
  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 disabled:opacity-40"
>
  <option value="">Mover a álbum...</option>
  {albumes.map((album) => (
    <option key={album.id} value={album.id}>
      {album.nombre}
    </option>
  ))}
</select>

<button
  type="button"
  onClick={() => void moverSeleccionados()}
  disabled={
    seleccionados.length === 0 ||
    !albumDestinoLote ||
    procesandoLote
  }
  className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-40"
>
  {procesandoLote ? "Procesando..." : "Mover seleccionados"}
</button>
<button
  type="button"
  onClick={() => void eliminarSeleccionados()}
  disabled={seleccionados.length === 0 || procesandoLote}
  className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-40"
>
  <Trash2 size={14} className="mr-1 inline" />
  Eliminar seleccionados
</button>
    <button
      type="button"
      onClick={() => setSeleccionados([])}
      disabled={seleccionados.length === 0 || procesandoLote}
      className="rounded-lg border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
    >
      Limpiar selección
    </button>
  </div>
</div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {archivosGaleria.map((archivo) => (
                    <article
                    
                      key={archivo.id}
                      className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                    >
                      <div className="flex items-center gap-2 border-b bg-gray-50 px-4 py-2">
  <input
    type="checkbox"
    checked={seleccionados.includes(archivo.id)}
    onChange={() => alternarSeleccion(archivo.id)}
    disabled={procesandoLote}
    aria-label={`Seleccionar ${archivo.nombre}`}
    className="h-4 w-4 rounded border-gray-300 text-emerald-700"
  />
  <span className="text-xs text-gray-500">
    Seleccionar archivo
  </span>
</div>
                      <button
                        type="button"
                        onClick={() => setArchivoAbierto(archivo)}
                        className="group relative flex h-44 w-full items-center justify-center overflow-hidden bg-gray-50"
                        title="Abrir archivo"
                      >
                        {renderizarPrevisualizacion(archivo)}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/20 group-hover:opacity-100">
                          <Eye size={28} />
                        </span>
                      </button>

                      <div className="space-y-2 p-3">
                        <h3
                          className="truncate text-sm font-semibold text-gray-800"
                          title={archivo.nombre}
                        >
                          {archivo.nombre}
                        </h3>

                        <p className="text-xs text-gray-500">
                          {archivo.tipo} · {archivo.extension.toUpperCase()}
                        </p>

                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <FolderOpen size={13} />
                          <span className="truncate">
                            {archivo.album?.nombre ?? "Sin álbum"}
                          </span>
                        </div>

                        {archivo.descripcion && (
                          <p className="line-clamp-2 text-xs text-gray-600">
                            {archivo.descripcion}
                          </p>
                        )}

                        <div className="flex items-center justify-between border-t pt-2 text-[11px] text-gray-400">
                          <span>{formatearFecha(archivo.createdAt)}</span>
                          <span>{formatearTamano(archivo.sizeBytes)}</span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span
                            className={`rounded-full px-2 py-1 text-[11px] ${
                              archivo.estado === "PUBLICADO"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {archivo.estado}
                          </span>

                          {!archivo.url && (
                            <span className="text-xs text-red-500">
                              Sin vista previa
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void abrirEdicion(archivo)}
                          className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 px-2 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <Pencil size={13} />
                          Editar archivo
                        </button>

                        <button
                          type="button"
                          onClick={() => void cambiarEstadoArchivo(archivo)}
                          className={`flex w-full items-center justify-center gap-2 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                            archivo.estado === "PUBLICADO"
                              ? "border-amber-600 text-amber-700 hover:bg-amber-50"
                              : "border-emerald-700 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {archivo.estado === "PUBLICADO" ? (
                            <>
                              <EyeOff size={13} />
                              Ocultar archivo
                            </>
                          ) : (
                            <>
                              <Eye size={13} />
                              Volver a publicar
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void eliminarArchivoGaleria(archivo)}
                          className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-600 px-2 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
                        >
                          <Trash2 size={13} />
                          Eliminar definitivamente
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {hayMas && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      disabled={cargandoGaleria}
                      onClick={() =>
                        void cargarArchivosGaleria({
                          albumId: vistaAlbumId,
                          q: busqueda,
                          tipo: filtroTipo,
                          pagina: pagina + 1,
                          agregar: true,
                        })
                      }
                      className="rounded-xl border px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {cargandoGaleria ? "Cargando..." : "Cargar más archivos"}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
          
        )}
        </>
)}  
      </section>

      {archivoAbierto && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setArchivoAbierto(null)}
        >
          <div
            className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b p-4">
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-gray-800">
                  {archivoAbierto.nombre}
                </h2>
                <p className="text-xs text-gray-500">
                  {archivoAbierto.tipo} · {archivoAbierto.extension.toUpperCase()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setArchivoAbierto(null)}
                className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Cerrar visor"
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-gray-100 p-3">
              {archivoAbierto.url ? (
                archivoAbierto.tipo === "DOCUMENTO" &&
                archivoAbierto.extension.toLowerCase() !== "pdf" ? (
                  <div className="p-8 text-center">
                    <FileText
                      size={56}
                      className="mx-auto mb-4 text-blue-600"
                    />
                    <p className="mb-4 text-gray-700">
                      Este formato de documento no se puede previsualizar aquí.
                    </p>
                    <a
                      href={archivoAbierto.url}
                      download={archivoAbierto.nombreOriginal}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                    >
                      <Download size={16} />
                      Descargar documento
                    </a>
                  </div>
                ) : (
                  renderizarPrevisualizacion(archivoAbierto, true)
                )
              ) : (
                <p className="text-sm text-red-600">
                  No se pudo generar la vista previa de este archivo.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
              <div className="text-xs text-gray-500">
                {archivoAbierto.album?.nombre ?? "Sin álbum"} ·{" "}
                {formatearTamano(archivoAbierto.sizeBytes)}
              </div>

              {archivoAbierto.url && (
                <a
                  href={archivoAbierto.url}
                  download={archivoAbierto.nombreOriginal}
                  className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Download size={16} />
                  Descargar
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {archivoEditando && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-lg font-bold text-gray-800">Editar archivo</h2>
              <button
                type="button"
                onClick={() => setArchivoEditando(null)}
                disabled={guardandoEdicion}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Cerrar edición"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label
                  htmlFor="nombreEdicion"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Nombre
                </label>
                <input
                  id="nombreEdicion"
                  type="text"
                  value={nombreEdicion}
                  onChange={(event) => setNombreEdicion(event.target.value)}
                  maxLength={150}
                  disabled={guardandoEdicion}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="descripcionEdicion"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Descripción (opcional)
                </label>
                <textarea
                  id="descripcionEdicion"
                  value={descripcionEdicion}
                  onChange={(event) =>
                    setDescripcionEdicion(event.target.value)
                  }
                  maxLength={500}
                  rows={3}
                  disabled={guardandoEdicion}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="albumEdicion"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Álbum
                </label>
                <select
                  id="albumEdicion"
                  value={albumEdicion}
                  onChange={(event) => setAlbumEdicion(event.target.value)}
                  disabled={guardandoEdicion}
                  className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
                >
                  <option value="">Sin álbum</option>
                  {albumes.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {errorEdicion && (
                <p className="text-sm text-red-600">{errorEdicion}</p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t p-5">
              <button
                type="button"
                onClick={() => setArchivoEditando(null)}
                disabled={guardandoEdicion}
                className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void guardarEdicion()}
                disabled={guardandoEdicion || !nombreEdicion.trim()}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-5xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Subir archivos multimedia
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Primero selecciona el álbum y después agrega los archivos.
                </p>
              </div>

              <button
                type="button"
                onClick={cerrarModal}
                disabled={subiendo}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
                aria-label="Cerrar modal"
              >
                <X size={22} />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-5">
              <div className="mb-5 rounded-xl border border-gray-200 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Álbum de destino
                    </h3>
                    <p className="text-sm text-gray-500">
                      Todos los archivos de esta carga se guardarán en este álbum.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCrearAlbumAbierto((actual) => !actual);
                      setErrorAlbum("");
                    }}
                    disabled={subiendo}
                    className="shrink-0 text-sm font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                  >
                    {crearAlbumAbierto ? "Cancelar" : "+ Crear álbum"}
                  </button>
                </div>

                <select
                  value={albumSeleccionadoId}
                  onChange={(event) =>
                    setAlbumSeleccionadoId(event.target.value)
                  }
                  disabled={subiendo || cargandoAlbumes || albumes.length === 0}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 disabled:bg-gray-100"
                >
                  <option value="">Selecciona un álbum</option>
                  {albumes.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.nombre}
                    </option>
                  ))}
                </select>

                {!albumSeleccionadoId && albumes.length > 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    Selecciona un álbum antes de agregar archivos.
                  </p>
                )}

                {albumes.length === 0 && !cargandoAlbumes && (
                  <p className="mt-2 text-xs text-amber-700">
                    Primero debes crear un álbum para poder subir archivos.
                  </p>
                )}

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
                        onChange={(event) => setNombreAlbum(event.target.value)}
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
                      onClick={() => void guardarAlbum()}
                      disabled={
                        guardandoAlbum || !nombreAlbum.trim() || subiendo
                      }
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {guardandoAlbum ? "Creando..." : "Guardar álbum"}
                    </button>
                  </div>
                )}

                {errorAlbum && (
                  <p className="mt-3 text-sm text-red-600">{errorAlbum}</p>
                )}
              </div>

              <label
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition ${
                  albumSeleccionadoId
                    ? "cursor-pointer border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
                    : "cursor-not-allowed border-gray-200 bg-gray-50 opacity-60"
                }`}
              >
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
                  disabled={subiendo || !albumSeleccionadoId}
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
                      <li key={`${error}-${indice}`}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {archivos.length > 0 && (
                <div className="mt-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-700">
                        Archivos seleccionados ({archivos.length})
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Álbum:{" "}
                        {albumes.find(
                          (album) => album.id === albumSeleccionadoId
                        )?.nombre ?? "Sin seleccionar"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {archivos.map((item, indice) => {
                      const tipo = obtenerTipoArchivo(item.archivo.name);

                      return (
                        <div
                          key={`${item.archivo.name}-${indice}`}
                          className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                        >
                          <div className="flex items-center gap-4 border-b bg-gray-50 p-3">
                            <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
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
                                {tipo} ·{" "}
                                {(item.archivo.size / (1024 * 1024)).toFixed(2)}{" "}
                                MB
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => eliminarArchivo(indice)}
                              disabled={subiendo}
                              className="shrink-0 rounded-lg p-2 text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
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
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
                                className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
                  {albumSeleccionadoId
                    ? "No has seleccionado archivos todavía."
                    : "Selecciona un álbum para habilitar la selección de archivos."}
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
                            ? (progresoSubida.completados /
                                progresoSubida.total) *
                              100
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
                className="rounded-xl border border-gray-300 px-5 py-2.5 font-medium text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={
                  archivos.length === 0 ||
                  !albumSeleccionadoId ||
                  archivos.some((item) => !item.nombre.trim()) ||
                  subiendo
                }
                onClick={() => void subirArchivos()}
                className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50"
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
