/* Vercel Web Analytics + Speed Insights.
   Hanya dimuat di deployment, bukan di localhost, agar preview lokal bersih.
   Aktifkan kedua fitur di dashboard Vercel: Project → Analytics / Speed Insights. */
(function () {
  var host = window.location.hostname;
  var isLocal =
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    window.location.protocol === "file:";

  if (isLocal) return;

  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };

  var analytics = document.createElement("script");
  analytics.defer = true;
  analytics.src = "/_vercel/insights/script.js";
  document.head.appendChild(analytics);

  var speedInsights = document.createElement("script");
  speedInsights.defer = true;
  speedInsights.src = "/_vercel/speed-insights/script.js";
  document.head.appendChild(speedInsights);
})();
