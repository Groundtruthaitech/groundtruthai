export type AoiSize = "500m" | "1km" | "5km";

export interface MapCrop {
  imageUrl: string;
  backgroundPosition: string;
  backgroundSize: string;
  label: string;
}

const tileUrls = [
  "/assets/tiles/region-a.svg",
  "/assets/tiles/region-b.svg",
  "/assets/tiles/region-c.svg",
  "/assets/tiles/region-d.svg"
];

export function getMapCrop(lat: number, lon: number, size: AoiSize): MapCrop {
  const hash = Math.abs(Math.floor((lat * 1000 + lon * 733) * 1000));
  const tileIndex = hash % tileUrls.length;
  const x = 18 + (hash % 57);
  const y = 16 + (Math.floor(hash / 7) % 60);
  const zoom = size === "500m" ? "340%" : size === "1km" ? "265%" : "190%";

  return {
    imageUrl: tileUrls[tileIndex],
    backgroundPosition: `${x}% ${y}%`,
    backgroundSize: zoom,
    label: `REGION-${String.fromCharCode(65 + tileIndex)} / ${size}`
  };
}
