import type { MetadataRoute } from "next"

// Lets the prototype be added to a phone's home screen and open full screen,
// without the browser's address bar.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pine One",
    short_name: "Pine One",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
