import BaoVeAdmin from "@/frontend/shared/BaoVeAdmin";
import KhungAdmin from "@/frontend/shared/KhungAdmin";
export default function Layout({ children }: LayoutProps<"/admin">) {
  return <BaoVeAdmin><KhungAdmin>{children}</KhungAdmin></BaoVeAdmin>;
}
