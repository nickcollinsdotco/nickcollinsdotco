# Tuning a background

Open the page with `?tune`, for example `/?tune`. Move the pointer or wait five
seconds. Changes apply live and persist in this browser. Use **Save version**
to compare settings. Choose **Copy parameters**, then transfer the values to
`S` at the top of the effect script. Keep the schema and the credit comment.
Reload without the query to check the defaults visitors get.

## Add an effect to this site

1. Put a plain script beside `bg-fx.js`. Keep its settings in an object called
   `S` and read that object when drawing. Use a unique title for each panel.
2. Define `SCHEMA` with the same nesting as `S`. Use `[min, max, step]` for
   sliders and a list of strings for a select. Booleans and CSS colours
   get controls automatically.
3. Copy the small loader from `const base` to the end of the `?tune` check in
   `bg-fx.js`. Give the panel its own title, for example
   `tune(S, SCHEMA, { title: "Project backdrop" })`. The loader shares
   `tune.js` and one DialKit root across effects. Keep it inside the same
   function as the settings.
4. Add `<script is:inline defer src="/fx/your-effect.js"></script>` to the
   Astro page. The loader uses `document.currentScript`, so it needs a classic
   script. Keep a CSS fallback, delay drawing until interaction or five
   seconds, respect reduced motion and pause out of view.
5. Review the new page and script in the budget and content tests. The
   current exception covers only the home hero. Run the site checks,
   including Lighthouse, and check the network with and without `?tune`.

## Licences

Keep the Canvas UI credit in `bg-fx.js` and [David Haz's licence](vendor/canvas-ui/LICENSE.md).
The adapted effect can run inside this website. Do not sell, sublicense or
redistribute the effect itself, including in a template, bundle or lab download.
DialKit 2.1.0 is MIT. Keep [Josh Puckett's licence](vendor/dialkit/LICENSE).
