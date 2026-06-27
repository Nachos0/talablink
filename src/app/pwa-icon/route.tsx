import { ImageResponse } from "next/og";

export function GET(request: Request) {
  const requested = Number(new URL(request.url).searchParams.get("size"));
  const size = [180, 192, 512].includes(requested) ? requested : 512;

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#168348",
          display: "flex",
          height: "100%",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            background: "white",
            borderRadius: "28%",
            color: "#168348",
            display: "flex",
            fontSize: size * 0.42,
            fontWeight: 800,
            height: "62%",
            justifyContent: "center",
            width: "68%",
          }}
        >
          T
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  );
}
