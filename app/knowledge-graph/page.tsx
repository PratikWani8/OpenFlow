import type { Metadata } from "next";
import Link from "next/link";
import KnowledgeGraph from "@/components/study/KnowledgeGraph";

export const metadata: Metadata = {
  title: "Knowledge dependency graph · OpenFlow",
  description:
    "Explore prerequisite relationships across DSA, Aptitude, and CS fundamentals using your live practice progress.",
};

export default function KnowledgeGraphPage() {
  return (
    <main className="wrap">
      <h1>Knowledge dependency graph</h1>
      <p>
        See how topics connect across tracks, spot incomplete prerequisites, and choose your next
        step from your saved progress.{" "}
        <Link href="/study">Back to study tools</Link>
      </p>
      <KnowledgeGraph />
    </main>
  );
}
