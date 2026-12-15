"use client";

// Grade page photo gallery: big view + front / side / top thumbnails (photos only: no 3D on catalogue pages, user 12-15).
import { useState } from "react";
import Image from "next/image";
import { PHOTOS, photo } from "@/config/catalogue";
import type { GradeId } from "@/bale/grades";

export function BaleGallery({ id, name }: { id: GradeId; name: string }) {
  const [view, setView] = useState<(typeof PHOTOS)[number]>("front");
  return (
    <div className="gal">
      <div className="gal-main">
        <Image key={view} src={photo(id, view)} alt={`${name} bale, ${view} view`} fill priority sizes="(min-width: 1024px) 50vw, 92vw" className="gal-img" />
        <span className="gal-view">{view} view</span>
      </div>
      <div className="gal-thumbs" role="tablist" aria-label="Bale views">
        {PHOTOS.map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className="gal-thumb">
            <Image src={photo(id, v)} alt="" fill sizes="120px" />
            <span>{v}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
