import KhungAdmin from "@/frontend/shared/KhungAdmin";
export default function Layout({ children }: LayoutProps<"/admin">) {
  return <KhungAdmin>{/* W05 (moduleC – Khánh): bọc thêm <BaoVeAdmin> ở đây */}{children}</KhungAdmin>;
}
