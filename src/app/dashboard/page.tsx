import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";

import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h1 className="text-4xl font-bold text-gray-800">Bienvenido</h1>

          <p className="text-gray-600 mt-2">
            Panel principal del Club Campestre
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-emerald-100 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-emerald-800">Usuario</h2>

              <p className="mt-3 text-gray-700">{session.user?.name}</p>
            </div>

            <div className="bg-cyan-100 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-cyan-800">Rol</h2>

              <p className="mt-3 text-gray-700">{session.user?.role}</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
