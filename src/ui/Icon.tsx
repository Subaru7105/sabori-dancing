/** 16×16のドット絵アイコン */
const PATHS = {
  trophy: 'M4 1h8v1h3v4h-1v1h-2v1h-1v1h-1v1H9v2h2v1h1v2H4v-2h1v-1h2v-2H6V9H5V8H4V7H2V6H1V2h3zM2 3v3h2V3zM12 3v3h2V3z',
  sound: 'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 6h1v4h-1zM12 4h1v8h-1zM14 2h1v12h-1z',
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={PATHS[name]} />
    </svg>
  );
}
