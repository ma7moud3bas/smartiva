"use client";

import { useState } from "react";

export default function ProductGallery({ photos, title }: { photos: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  return <div className="product-gallery">
    <img className="product-gallery-main" src={photos[index] || "/product_placeholder.jpg"} alt={title} />
    {photos.length > 1 && <div className="product-gallery-thumbnails" aria-label="Product images">
      {photos.map((photo, i) => <button key={photo} type="button" aria-label={`Show product image ${i + 1}`}
        aria-pressed={index === i} onClick={() => setIndex(i)}><img src={photo} alt="" /></button>)}
    </div>}
  </div>;
}
