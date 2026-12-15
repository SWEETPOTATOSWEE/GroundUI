import type { Metadata } from "next";
import { ColorsWorkbench } from "../_components/ColorsWorkbench";

export const metadata: Metadata = {
  title: "G2 Shape Lab",
};

export default function ShapesPage() {
  return <ColorsWorkbench defaultView="g2-shape-lab" />;
}
