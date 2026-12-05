import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return <Dashboard />;
}
