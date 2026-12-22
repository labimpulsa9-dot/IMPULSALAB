import TiendaCabecera from "@/components/tienda/TiendaCabecera";

export const metadata = {
  title: "Tienda | IMPULSA LAB",
  description: "Sacos universitarios personalizados y productos de emprendedores de IMPULSA LAB.",
};

export default function TiendaLayout({ children }) {
  return (
    <div className="flex-1 min-h-screen bg-stone-50 text-[#020201] font-inter">
      <TiendaCabecera />
      {children}
    </div>
  );
}