import { AdminLocaleProvider } from "@/components/admin/admin-locale"
import "../admin.css"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Admin" }

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminLocaleProvider>{children}</AdminLocaleProvider>
}
