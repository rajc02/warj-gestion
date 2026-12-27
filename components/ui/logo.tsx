export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-[10px] bg-acento text-[17px] font-extrabold"
      >
        W
      </div>
      <div>
        <div className="text-base leading-tight font-extrabold tracking-tight">WARJ Gestión</div>
        <div className="text-xs text-texto-suave">Distribuidores S.A.C.</div>
      </div>
    </div>
  );
}
