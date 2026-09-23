import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  return (
    <div>

      <div className="mb-8">

        <h1 className="text-4xl font-bold text-gray-800">
          Dashboard
        </h1>

        <p className="text-gray-600 mt-2">
          Bienvenido {session?.user?.name}
        </p>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="bg-white p-6 rounded-3xl shadow-md">

          <h2 className="text-lg font-semibold text-gray-700">
            Rol
          </h2>

          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {session?.user?.role}
          </p>

        </div>

        <div className="bg-white p-6 rounded-3xl shadow-md">

          <h2 className="text-lg font-semibold text-gray-700">
            Número Acción
          </h2>

          <p className="mt-3 text-3xl font-bold text-cyan-700">
            {session?.user?.accionNumber}
          </p>

        </div>

        <div className="bg-white p-6 rounded-3xl shadow-md">

          <h2 className="text-lg font-semibold text-gray-700">
            Correo
          </h2>

          <p className="mt-3 text-lg font-bold text-orange-700 break-all">
            {session?.user?.email}
          </p>

        </div>

      </div>

    </div>
  );
}