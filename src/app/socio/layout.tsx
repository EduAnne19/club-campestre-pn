
import SocioSidebar from "@/components/layout/SocioSidebar";

export default function SocioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <SocioSidebar />

      <main className="min-w-0 flex-1 overflow-auto p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
