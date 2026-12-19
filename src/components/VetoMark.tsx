import React from "react";

export function VetoMark({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Veto emblem"
    >
      {/* Architectural chamfered seal */}
      <path
        d="M8 4H56L60 8V56L56 60H8L4 56V8L8 4Z"
        fill="#141311"
      />
      {/* Left precision blade of the V */}
      <path
        d="M16 17H25.5L32 37.5L38.5 17H48L36.2 49H27.8L16 17Z"
        fill="#F6F3EC"
      />
      {/* Vermilion Veto slash / proof gate bar */}
      <path
        d="M13 33.5L51 23.5V29.5L13 39.5V33.5Z"
        fill="#D9381E"
      />
    </svg>
  );
}
