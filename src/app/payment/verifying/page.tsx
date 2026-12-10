import type { Metadata } from "next";
import { Verifying } from "./Verifying";

export const metadata: Metadata = { title: "Verifying — Quillion Black", robots: { index: false } };

export default function Page() {
  return <Verifying />;
}
