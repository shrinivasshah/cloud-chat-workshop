# Real shadcn/ui, not a visual imitation

The primitives in `apps/web/components/ui/` were generated in this repository with the official **shadcn CLI 4.23.0** on 2026-11-19:

```sh
npx shadcn@4.23.0 add button card input textarea label badge avatar separator scroll-area alert native-select tabs -c apps/web -y
```

`components.json` uses the official `new-york` registry, JavaScript (`tsx: false`), React Server Components, and CSS variables. The generated primitives are checked in and owned by this application. The CLI currently generates the `cn` helper package and `radix-ui` imports. Tailwind 4 uses the official PostCSS plugin. No third-party component registry or remote runtime UI fetch is used.

The visible forms, buttons, cards, identity avatars, badges, labels, alerts and native selects use these actual components. Semantic headings, articles, lists, times and source links are ordinary accessible HTML. The theme and layout live in `app/style.css` and `app/WorkshopUI.jsx`. Normal user names and message bodies render as escaped text, not HTML.

Source: [official Next.js installation](https://ui.shadcn.com/docs/installation/next), [JavaScript configuration](https://ui.shadcn.com/docs/javascript), [Tailwind 4](https://ui.shadcn.com/docs/tailwind-v4). The repo contains generated component source; running the CLI again is not needed to run a checkpoint.
