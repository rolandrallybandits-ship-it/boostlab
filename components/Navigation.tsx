
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gauge, Cpu, Wrench, Car, Flag } from "lucide-react";

export default function Navigation() {
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Quick Builder", icon: Gauge },
    { href: "/advanced", label: "Advanced Engineering", icon: Cpu },
    { href: "/engine-builder", label: "Mechanical Builder", icon: Wrench },
    { href: "/vehicle", label: "Vehicle Simulator", icon: Car },
    { href: "/drive", label: "Drive", icon: Flag },
  ];

  return (
    <nav className="border-b border-slate-800 bg-[#090c12]">

      <div className="mx-auto flex max-w-7xl flex-wrap gap-3 px-6 py-3">

        {links.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
              pathname === item.href
                ? "bg-orange-500/10 text-orange-400"
                : "text-slate-500 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <item.icon size={17} />
            {item.label}
          </Link>
        ))}

      </div>

    </nav>
  );
}
