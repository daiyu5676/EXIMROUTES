"use client";

// Filterable grade grid for /catalogue: family tabs (all / paper / aluminium), cards swap front → side photo on hover.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FAMILIES, PRODUCTS, photo, type Family } from "@/config/catalogue";

export function CatalogueGrid() {
  const [fam, setFam] = useState<Family | "all">("all");
  const list = PRODUCTS.filter((p) => fam === "all" || p.family === fam);
  return (
    <>
      <div role="tablist" aria-label="Filter grades" className="cat-tabs">
        {FAMILIES.map((f) => {
          const n = f.id === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.family === f.id).length;
          return (
            <button key={f.id} role="tab" type="button" aria-selected={fam === f.id} onClick={() => setFam(f.id)} className="cat-tab">
              {f.label} <span>{n}</span>
            </button>
          );
        })}
      </div>

      <ul className="cat-grid">
        {list.map((p, i) => (
          <li key={p.id} style={{ "--i": i } as React.CSSProperties}>
            <Link href={`/catalogue/${p.id}`} className="cat-card">
              <div className="cat-shot">
                <Image src={photo(p.id, "front")} alt={`${p.name} bale`} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="cat-shot-a" />
                <Image src={photo(p.id, "side")} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="cat-shot-b" />
                <span className="cat-chip">{p.label}</span>
              </div>
              <div className="cat-body">
                <p className="cat-std">{p.family === "metal" ? "Aluminium" : "Recovered paper"} · {p.standard}</p>
                <h2 className="cat-name">{p.name}</h2>
                <p className="cat-sum">{p.summary}</p>
                <span className="cat-more">
                  View grade
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" /></svg>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
