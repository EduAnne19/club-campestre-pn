
"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CalendarDays,
  ChevronRight,
  FileText,
  FolderOpen,
  Images,
  Music,
  Play,
  Video,
} from "lucide-react";

type TipoArchivo = "IMAGEN" | "VIDEO" | "DOCUMENTO" | "AUDIO";

type ArchivoGaleria = {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipo: TipoArchivo;
  createdAt: string;
  url: string;
};

type AlbumGaleria = {
  id: string;
  nombre: string;
  descripcion: string | null;
  createdAt: string;
  portadaUrl: string | null;
  totalArchivos: number;
};

type FiltroTipo = "TODOS" | TipoArchivo;

const FILTROS: { valor: FiltroTipo; texto: string }[] = [
  { valor: "TODOS", texto: "Todos" },
  { valor: "IMAGEN", texto: "Fotografías" },
  { valor: "VIDEO", texto: "Videos" },
  { valor: "DOCUMENTO", texto: "Documentos" },
  { valor: "AUDIO", texto: "Audios" },
];

function formatoFecha(fecha: string) {
  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return "";

  return valor.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function etiquetaTipo(tipo: TipoArchivo) {
  switch (tipo) {
    case "IMAGEN":
      return "Fotografía";
    case "VIDEO":
      return "Video";
    case "AUDIO":
      return "Audio";
    default:
      return "Documento";
  }
}

export default function SocioGaleriaPage() {
  const [albumes, setAlbumes] = useState<AlbumGaleria[]>([]);
  const [albumSeleccionado, setAlbumSeleccionado] =
    useState<AlbumGaleria | null>(null);

  const [archivos, setArchivos] = useState<ArchivoGaleria[]>([]);
  const [filtro, setFiltro] = useState<FiltroTipo>("TODOS");

  const [cargando, setCargando] = useState(true);
  const [cargandoArchivos, setCargandoArchivos] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);

  const [error, setError] = useState("");
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [totalArchivos, setTotalArchivos] = useState(0);

  useEffect(() => {
    const cargarAlbumes = async () => {
      try {
        const response = await fetch("/api/socio/galeria", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "No se pudo cargar la galería.");
        }

        setAlbumes(data.albumes ?? []);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Ocurrió un error al cargar la galería."
        );
      } finally {
        setCargando(false);
      }
    };

    cargarAlbumes();
  }, []);

  const cargarArchivos = async (
    albumId: string,
    tipo: FiltroTipo,
    numeroPagina: number,
    agregar: boolean
  ) => {
    try {
      if (agregar) {
        setCargandoMas(true);
      } else {
        setCargandoArchivos(true);
        setError("");
      }

      const parametros = new URLSearchParams({
        albumId,
        page: String(numeroPagina),
        limit: "40",
      });

      if (tipo !== "TODOS") {
        parametros.set("tipo", tipo);
      }

      const response = await fetch(
        `/api/socio/galeria?${parametros.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar los archivos.");
      }

      setArchivos((anteriores) =>
        agregar ? [...anteriores, ...data.archivos] : data.archivos
      );

      setPagina(data.pagina);
      setHayMas(data.hayMas);
      setTotalArchivos(data.total);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al cargar los archivos."
      );
    } finally {
      setCargandoArchivos(false);
      setCargandoMas(false);
    }
  };

  const abrirAlbum = (album: AlbumGaleria) => {
    setAlbumSeleccionado(album);
    setFiltro("TODOS");
    setArchivos([]);
    setPagina(1);
    setHayMas(false);

    cargarArchivos(album.id, "TODOS", 1, false);
  };

  const cambiarFiltro = (nuevoFiltro: FiltroTipo) => {
    if (!albumSeleccionado || nuevoFiltro === filtro) return;

    setFiltro(nuevoFiltro);
    setArchivos([]);
    setPagina(1);

    cargarArchivos(albumSeleccionado.id, nuevoFiltro, 1, false);
  };

  const cargarMas = () => {
    if (!albumSeleccionado || cargandoMas || !hayMas) return;

    cargarArchivos(
      albumSeleccionado.id,
      filtro,
      pagina + 1,
      true
    );
  };

  const regresarAlbumes = () => {
    setAlbumSeleccionado(null);
    setArchivos([]);
    setFiltro("TODOS");
    setError("");
  };

  const totalGeneral = albumes.reduce(
    (total, album) => total + album.totalArchivos,
    0
  );

  return (
    <main className="space-y-8 pb-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-700 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12">
        <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 right-32 h-64 w-64 rounded-full bg-white/5" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Camera size={25} />
          </div>

          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-200">
            Club Campestre PN
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            Nuestra galería
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-emerald-50 sm:text-base">
            Revive los mejores momentos, eventos y experiencias que
            compartimos como comunidad en nuestro club.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              <FolderOpen size={16} />
              {albumes.length} álbumes
            </div>

            <div className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              <Images size={16} />
              {totalGeneral} archivos
            </div>
          </div>
        </div>
      </section>

      {albumSeleccionado ? (
        <section className="space-y-6">
          <button
            type="button"
            onClick={regresarAlbumes}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <ArrowLeft size={17} />
            Regresar a los álbumes
          </button>

          <div>
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <FolderOpen size={23} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Álbum seleccionado
                </p>

                <h2 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
                  {albumSeleccionado.nombre}
                </h2>

                {albumSeleccionado.descripcion && (
                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {albumSeleccionado.descripcion}
                  </p>
                )}

                <p className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                  <CalendarDays size={14} />
                  {formatoFecha(albumSeleccionado.createdAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTROS.map((opcion) => (
              <button
                key={opcion.valor}
                type="button"
                onClick={() => cambiarFiltro(opcion.valor)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filtro === opcion.valor
                    ? "bg-emerald-800 text-white shadow-sm"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-800"
                }`}
              >
                {opcion.texto}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {cargandoArchivos ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-2xl bg-gray-100"
                />
              ))}
            </div>
          ) : archivos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-14 text-center">
              <Images className="mx-auto text-gray-400" size={34} />
              <h3 className="mt-4 font-semibold text-gray-800">
                No hay archivos en esta categoría
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Prueba seleccionando otro filtro.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-500">
                  Mostrando {archivos.length} de {totalArchivos} archivos
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {archivos.map((archivo) => (
                  <article
                    key={archivo.id}
                    className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="relative overflow-hidden bg-gray-100">
                      {archivo.tipo === "IMAGEN" ? (
                        <a
                          href={archivo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block"
                        >
                          <img
                            src={archivo.url}
                            alt={archivo.nombre}
                            loading="lazy"
                            className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        </a>
                      ) : archivo.tipo === "VIDEO" ? (
                        <video
                          src={archivo.url}
                          controls
                          preload="metadata"
                          className="h-64 w-full bg-black object-contain"
                        />
                      ) : archivo.tipo === "AUDIO" ? (
                        <div className="flex h-64 flex-col items-center justify-center gap-5 bg-gradient-to-br from-emerald-50 to-gray-100 p-5">
                          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-800">
                            <Music size={35} />
                          </div>
                          <audio
                            src={archivo.url}
                            controls
                            preload="metadata"
                            className="w-full max-w-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex h-64 flex-col items-center justify-center gap-4 bg-gradient-to-br from-gray-50 to-emerald-50">
                          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-800">
                            <FileText size={35} />
                          </div>

                          <a
                            href={archivo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900"
                          >
                            Abrir documento
                            <ChevronRight size={16} />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                        {etiquetaTipo(archivo.tipo)}
                      </span>

                      <h3 className="mt-3 break-words font-semibold text-gray-900">
                        {archivo.nombre}
                      </h3>

                      {archivo.descripcion ? (
                        <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-gray-600">
                          {archivo.descripcion}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm italic text-gray-400">
                          Sin descripción.
                        </p>
                      )}

                      <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-400">
                        {formatoFecha(archivo.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {hayMas && (
                <div className="flex justify-center pt-3">
                  <button
                    type="button"
                    onClick={cargarMas}
                    disabled={cargandoMas}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cargandoMas ? "Cargando..." : "Cargar más archivos"}
                    {!cargandoMas && <ChevronRight size={17} />}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section>
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
              Recuerdos del club
            </p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              Explora nuestros álbumes
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Selecciona un álbum para ver sus fotografías, videos,
              documentos y audios.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {cargando ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl bg-gray-100"
                />
              ))}
            </div>
          ) : albumes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <Images size={30} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-gray-800">
                Próximamente habrá nuevos recuerdos
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                En este espacio encontrarás los archivos y recuerdos
                de las actividades y eventos del Club Campestre.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {albumes.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => abrirAlbum(album)}
                  className="group overflow-hidden rounded-2xl border border-gray-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
                >
                  <div className="relative h-56 overflow-hidden bg-gradient-to-br from-emerald-100 to-gray-100">
                    {album.portadaUrl ? (
                      <img
                        src={album.portadaUrl}
                        alt={album.nombre}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 text-emerald-800">
                        <FolderOpen size={48} strokeWidth={1.4} />
                        <span className="text-sm font-medium">
                          Álbum del club
                        </span>
                      </div>
                    )}

                    <div className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
                      {album.totalArchivos} archivos
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-gray-900 transition group-hover:text-emerald-800">
                          {album.nombre}
                        </h3>

                        {album.descripcion ? (
                          <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">
                            {album.descripcion}
                          </p>
                        ) : (
                          <p className="mt-2 text-sm italic text-gray-400">
                            Álbum de recuerdos del club.
                          </p>
                        )}
                      </div>

                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 transition group-hover:bg-emerald-800 group-hover:text-white">
                        <ChevronRight size={20} />
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-400">
                      <CalendarDays size={14} />
                      {formatoFecha(album.createdAt)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
