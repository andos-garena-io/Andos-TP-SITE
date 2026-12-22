// Tailwind v3 static build config (Play CDN ka replacement, P17 phase-2).
// Regen: npm i -D tailwindcss@3.4.17 && npx tailwindcss -i <input(@tailwind directives)> -o src/tailwind.generated.css -c tools/tailwind.config.cjs
// Safelist: runtime-captured class tokens (CDN-era capture se) — naye runtime classes
// aaye to site par load karke <style> se tokens nikaal kar yahan add karna.
module.exports = {
  content: ['./index.html', './assets/js/*.js', './assets/css/*.css', './src/**/*.js', './bug-v1.0.html'],
  safelist: [], // NOTE: pehla build safelist=/tmp/tw-safelist.json (232 runtime tokens) se bana tha
  theme: { extend: {
    fontFamily: { sans: ['Plus Jakarta Sans', 'sans-serif'] },
    colors: { jio:'#005AFF', airtel:'#E40000', fb:'#1877F2', amazon:'#00A8E1', yt:'#FF0000', insta:'#E1306C', ff:'#F97316', redeem:'#34A853', primary:'#4F46E5', primaryDark:'#3730A3' },
  }},
  corePlugins: { preflight: true },
};
