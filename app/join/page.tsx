import type { Metadata } from "next";
import JoinForm from "./JoinForm";

const title = "Fixxer is hiring technicians in Patna";
const description =
  "Repair ACs, fridges and washing machines with Fixxer. Apply on your phone in 5 short steps. No CV and no fee.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "https://fixxer.in/join", siteName: "Fixxer" },
};

export default function JoinPage() {
  return <JoinForm />;
}
