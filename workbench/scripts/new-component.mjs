import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const slug = process.argv[2];
if (
  !slug ||
  !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug) ||
  slug.length > 60
) {
  console.error(
    "Use: npm run new -- my-component (lowercase letters, numbers and hyphens).",
  );
  process.exit(1);
}
const root = fileURLToPath(new URL("../src/experiments/", import.meta.url));
const folder = path.join(root, slug);
const title = slug
  .split("-")
  .map((w) => w[0].toUpperCase() + w.slice(1))
  .join(" ");
try {
  await mkdir(folder);
} catch (error) {
  if (error.code === "EEXIST") {
    console.error(`Experiment "${slug}" already exists. Nothing changed.`);
    process.exit(1);
  }
  throw error;
}
await writeFile(
  path.join(folder, "Demo.tsx"),
  `import { useState, type CSSProperties } from 'react';
import type { DemoProps } from '../../lib/types';
import './styles.css';

export default function Demo({ values, reducedMotion }: DemoProps) {
  const [count, setCount] = useState(0);
  return <div className="${slug}-demo" data-reduced={reducedMotion} style={{ '--accent': values.accent } as CSSProperties}>
    <span>YOUR NEXT EXPERIMENT</span>
    <h3>{String(values.title)}</h3>
    <button onClick={() => setCount(count + 1)}>Try it · {count}</button>
  </div>;
}
`,
);
await writeFile(
  path.join(folder, "styles.css"),
  `.${slug}-demo { width: 280px; max-width: 100%; padding: 28px; background: #20241c; border: 1px solid #47523c; border-radius: 20px; color: #e9efdf; font: 13px/1.5 Arial, sans-serif; }
.${slug}-demo > span { font-size: 9px; letter-spacing: 1px; color: #b8c5a7; }
.${slug}-demo h3 { font-size: 24px; font-weight: 500; }
.${slug}-demo button { border: 0; padding: 10px 16px; border-radius: 7px; background: var(--accent); color: #17220f; cursor: pointer; }
.${slug}-demo button:focus-visible { outline: 2px solid white; outline-offset: 4px; }
.${slug}-demo button:active { transform: scale(.97); }
`,
);
await writeFile(
  path.join(folder, "meta.ts"),
  `import type { Experiment } from '../../lib/types';
import component from './Demo';

export default {
  id: '${slug}', title: '${title}', category: 'Cards',
  date: '${new Date().toISOString().slice(0, 10)}',
  description: 'A new idea, taking shape.',
  hint: 'Press the button to try it.', tags: ['experiment'],
  inspiration: { name: 'An original experiment', url: 'https://www.nickcollins.co' },
  component,
  controls: [
    { key: 'accent', label: 'Accent', type: 'color', default: '#b6ef68' },
    { key: 'title', label: 'Title', type: 'text', default: '${title}' },
  ],
} satisfies Experiment;
`,
);
console.log(
  `Created src/experiments/${slug}/. Edit Demo.tsx, styles.css, and meta.ts. The library discovers it automatically.`,
);
