# Bruhs bug reporting

The `bruhs-report` Vercel project builds this directory from the monorepo. It serves `report.bruhs.dev`. The root temporarily redirects to the current default project. Each project has a stable URL such as `/bruhs-ai`. Add projects in `src/lib/report-projects.ts`; existing app links can pass optional `version` and `platform` query parameters.

Run `pnpm dev:report` to work on the form and `pnpm check:report` to type-check, build and test it. Astro serves the static pages locally. Use Vercel dev or a preview deployment to exercise the same-origin `/api/report` function.

The function submits to the [shared Convex backend](../api/README.md#bug-reports). Set `REPORT_CONVEX_SITE_URL` to the deployment’s HTTP Actions URL and `REPORT_INTAKE_SECRET` to the matching server-side secret. Give previews a separate test backend before enabling submissions there. Never expose these values in browser code.

A successful submission returns 201 after storage commits. An identical retry returns 200 and keeps one row. Production reports are private in the Convex dashboard’s `bugReports` table.
