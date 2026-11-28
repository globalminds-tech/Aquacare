import * as React from "react";
import { cn } from "cn";

export function WaterWaveDivider({
  className,
  fill = "#01127E",
}: {
  className?: string;
  fill?: string;
}) {
  return (
    <svg
      viewBox="0 0 1440 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("block w-full h-10 md:h-14", className)}
    >
      <path
        d="M0 32C240 68 480 68 720 34C960 0 1200 0 1440 34V72H0V32Z"
        fill={fill}
      />
    </svg>
  );
}

export function DropletAccent({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-5 shrink-0", className)}
    >
      <path
        d="M16 3C16 3 7 13.4 7 20C7 24.97 11.03 29 16 29C20.97 29 25 24.97 25 20C25 13.4 16 3 16 3Z"
        fill="url(#aquaDropGrad)"
      />
      <path
        d="M12.5 19.5C12.5 22 14.2 24.2 16.5 24.7"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.8"
      />
      <defs>
        <linearGradient id="aquaDropGrad" x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0EA5E9" />
          <stop offset="1" stopColor="#0A12A1" />
        </linearGradient>
      </defs>
    </svg>
  );
}
