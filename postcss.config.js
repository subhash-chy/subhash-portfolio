/** @type {import('postcss-load-config').Config} */
module.exports = {
  plugins: {
    // Tailwind CSS v4 ships its own PostCSS plugin (includes autoprefixer).
    "@tailwindcss/postcss": {},
  },
};
