"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Wrench, ClipboardList, Boxes, History, LogOut } from "lucide-react";
import { TechnicianAuthProvider, useTechnicianAuth } from "@/app/context/TechnicianAuthContext";

const links = [
  { href: "/technician", label: "Dashboard", icon: Wrench },
  { href: "/technician/jobs", label: "Jobs", icon: ClipboardList },
  { href: "/technician/parts", label: "Parts", icon: Boxes },
  { href: "/technician/part-transactions", label: "Transactions", icon: History },
];

function PortalFrame({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useTechnicianAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/technician/login";

  useEffect(() => {
    if (!loading && !user && !isLogin) router.replace("/technician/login");
    if (!loading && user && isLogin) router.replace("/technician");
  }, [loading, user, isLogin, router]);

  if (isLogin) return <>{children}</>;
  if (loading || !user) return <div className="tech-loading">Checking technician session…</div>;

  return <div className="tech-app">
    <header className="tech-header">
      <Link className="tech-brand" href="/technician"><span className="tech-brand-mark">F</span><span>Fixxer <small>Technician</small></span></Link>
      <nav className="tech-nav" aria-label="Technician navigation">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href || href !== "/technician" && pathname.startsWith(`${href}/`) ? "active" : ""}><Icon size={17} />{label}</Link>)}
      </nav>
      <div className="tech-account"><span>{user.technician.name || user.fullName || "Technician"}</span><button className="tech-button ghost" onClick={() => void logout()}><LogOut size={16} />Sign out</button></div>
    </header>
    <main className="tech-main">{children}</main>
    <nav className="tech-bottom-nav" aria-label="Technician navigation">
      {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={pathname === href || href !== "/technician" && pathname.startsWith(`${href}/`) ? "active" : ""}><Icon size={19} /><span>{label}</span></Link>)}
    </nav>
  </div>;
}

export default function TechnicianShell({ children }: { children: React.ReactNode }) {
  return <TechnicianAuthProvider><PortalFrame>{children}</PortalFrame></TechnicianAuthProvider>;
}
