import Link from "next/link";

export default function SiteNav() {
  return <nav className="mb-6 flex gap-6">
    <Link href="/">Web / Azure</Link>
    <Link href="/ai">AI / Data</Link>
  </nav>;
}
