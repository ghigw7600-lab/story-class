"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/about", label: "학원 소개" },
  { href: "/courses", label: "교습과정·교습비" },
  { href: "/teachers", label: "강사 소개" },
  { href: "/courses#refund", label: "환불 기준" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="s-nav" aria-label="주 메뉴">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} aria-current={!i.href.includes("#") && path === i.href ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
