import { redirect } from "next/navigation";

// The dashboard is the home screen; proxy.ts sends logged-out users on to /login.
export default function Home() {
  redirect("/documents");
}
