// W16 → frontend/moduleB/soan-bai/TrangSoanBai (Thịnh)
import TrangSoanBai from "@/frontend/moduleB/soan-bai/TrangSoanBai";
export default async function Page({ params }: PageProps<"/admin/bai-viet/[id]">) { const { id } = await params; return <TrangSoanBai id={id} />; }
