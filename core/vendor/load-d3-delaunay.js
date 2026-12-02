const bundleUrl = new URL("./d3-delaunay-6.0.4.min.js", import.meta.url);

function loadDelaunayBundle() {
  if (window.d3?.Delaunay) return Promise.resolve(window.d3.Delaunay);

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = bundleUrl.href;
    script.async = true;
    script.onload = () => {
      if (window.d3?.Delaunay) resolve(window.d3.Delaunay);
      else reject(new Error("The local D3-Delaunay bundle did not expose Delaunay."));
    };
    script.onerror = () => reject(new Error("Could not load the local D3-Delaunay bundle."));
    document.head.append(script);
  });
}

export const Delaunay = await loadDelaunayBundle();
