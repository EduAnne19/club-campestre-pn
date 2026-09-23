"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  Users,
  Newspaper,
  LogOut,
  Menu,
  ChevronLeft,
} from "lucide-react";

import { signOut } from "next-auth/react";

const links = [
  {
    name: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    name: "Calendario",
    href: "/admin/calendario",
    icon: CalendarRange,
  },
  {
    name: "Reservas",
    href: "/admin/reservas",
    icon: CalendarDays,
  },
  {
    name: "Socios",
    href: "/admin/socios",
    icon: Users,
  },
  {
    name: "Publicaciones",
    href: "/admin/publicaciones",
    icon: Newspaper,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const [abierto, setAbierto] = useState(true);

  return (
    <aside
      className={`min-h-screen shrink-0 bg-emerald-900 text-white flex flex-col transition-all duration-300 ${
        abierto ? "w-45" : "w-20"
      }`}
    >
      {/* ENCABEZADO */}

      <div
        className={`border-b border-emerald-800 ${
          abierto ? "p-6" : "p-4"
        }`}
      >
        <div
          className={`flex items-center ${
            abierto ? "justify-between" : "justify-center"
          }`}
        >
          {abierto && (
            <div>
              <h1 className="text-3xl font-bold">
                CCPN
              </h1>

              <p className="mt-2 text-sm text-emerald-200">
                Panel Administrativo
              </p>
            </div>
          )}

          {!abierto && (
            <span className="text-xl font-bold">
              C
            </span>
          )}

          <button
            type="button"
            onClick={() => setAbierto((actual) => !actual)}
            title={
              abierto
                ? "Contraer menú"
                : "Expandir menú"
            }
            aria-label={
              abierto
                ? "Contraer menú"
                : "Expandir menú"
            }
            className="rounded-xl p-2 transition hover:bg-emerald-800"
          >
            {abierto ? (
              <ChevronLeft size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>
        </div>
      </div>

      {/* NAVEGACIÓN */}

      <nav
        className={`flex-1 space-y-2 ${
          abierto ? "p-4" : "p-3"
        }`}
      >
        {links.map((link) => {
          const Icon = link.icon;

          const active =
            pathname === link.href;

          return (
            <Link
              key={link.href}
              href={link.href}
              title={!abierto ? link.name : undefined}
              className={`flex items-center rounded-2xl transition ${
                abierto
                  ? "gap-3 px-4 py-3"
                  : "justify-center px-3 py-3"
              } ${
                active
                  ? "bg-white text-emerald-900 font-semibold"
                  : "hover:bg-emerald-800"
              }`}
            >
              <Icon size={22} />

              {abierto && (
                <span>
                  {link.name}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* CERRAR SESIÓN */}

      <div
        className={`border-t border-emerald-800 ${
          abierto ? "p-4" : "p-3"
        }`}
      >
        <button
          type="button"
          onClick={() => signOut()}
          title={
            !abierto
              ? "Cerrar sesión"
              : undefined
          }
          className={`flex w-full items-center rounded-2xl bg-red-500 py-3 transition hover:bg-red-600 ${
            abierto
              ? "justify-center gap-2"
              : "justify-center"
          }`}
        >
          <LogOut size={20} />

          {abierto && (
            <span>
              Cerrar sesión
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}