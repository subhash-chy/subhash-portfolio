/**
 * Tailwind CSS v4 handles the whole pipeline, so there is nothing else to load
 * here. The config is intentionally untyped: `postcss-load-config` ships the
 * types, but it is not a dependency of the app.
 */
module.exports = {
  plugins: {
    // Tailwind CSS v4 ships its own PostCSS plugin (includes autoprefixer).
    "@tailwindcss/postcss": {},
  },
};
