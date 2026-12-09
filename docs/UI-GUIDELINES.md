# HireFlow: UI Guidelines (shadcn/ui)

Ei project e UI **shadcn/ui** diye banano hobe. Shudhu raw Tailwind diye nijer moto button, input, card, modal banano **jabe na**.

## Project er current setup (client/)
- `components.json` ache: style `base-nova`, baseColor `neutral`, cssVariables `true`, icon `lucide`
- Alias: `@/components`, `@/components/ui`, `@/lib/utils`, `@/hooks`
- UI component jabe `src/components/ui/`. Ekhon shudhu `card.tsx` ache.
- Theme color `src/app/globals.css` er CSS variable e (`--primary`, `--background`, `--muted` ...)
- Icon: `lucide-react`

## Rules
1. **Age shadcn component khujo.** Notun UI lekhar age check koro shadcn e ache kina. Thakle sheta-i use korbe.
2. Component add korte CLI use korbe, nije hat e likhbe na:
   ```bash
   cd client
   npx shadcn@latest add button input label form
   ```
   `components.json` ache, tai CLI sheta pore kaj korbe. Command er age bolbe ki add korbe.
3. `src/components/ui/` er file **bhalo karon chara edit korbe na.** Custom design dorkar hole `className` prop diye ba wrapper component banao.
4. Rong hardcode korbe na (`bg-blue-500`, `text-gray-700`, `#fff`). Theme token use koro: `bg-primary`, `text-primary-foreground`, `bg-muted`, `text-muted-foreground`, `border`, `bg-destructive`, `bg-card`
5. Class merge e `cn()` use koro (`import { cn } from "@/lib/utils"`).
6. Icon shudhu `lucide-react` theke.
7. Dark mode token diye automatic hobe, alada `dark:` rong likhbe na.
8. Notun component install er age ba onno UI library (MUI, Chakra, Ant) **add korbe na**.
9. Spacing ar size consistent rakhbe, `p-4`, `gap-4`, `rounded-xl` er moto.

## Kon kaj e kon component
| Kaj | shadcn component |
|---|---|
| Button, link button | `button` |
| Form (login, register, job post) | `form`, `input`, `textarea`, `label`, `select`, `checkbox`, `radio-group`, `switch` |
| Card (job, company, stat) | `card` |
| Table (applicant, user list) | `table`, `data-table` pattern |
| Modal, confirm | `dialog`, `alert-dialog` |
| Side panel (mobile filter) | `sheet` |
| Dropdown, user menu | `dropdown-menu`, `avatar` |
| Tab (dashboard) | `tabs` |
| Status tag (Applied, Hired) | `badge` |
| Toast message | `sonner` |
| Loading | `skeleton`, `spinner` |
| Pagination | `pagination` |
| Dashboard layout | `sidebar` |
| Search box, command | `command`, `popover` |
| Date (deadline, interview) | `calendar`, `popover` |
| Error, notice | `alert` |
| Separator, tooltip | `separator`, `tooltip` |

## Form pattern
`react-hook-form` + `zod` + shadcn `form`. Zod schema ta server er validation er moto rakhbe.
(Prothome `react-hook-form` ar `@hookform/resolvers` install lagbe, AI ke bolo karon bole permission nite.)

## Status badge rong
Application stage ar job status er jonno ekta shared `StatusBadge` component banano hobe:
| Status | Style |
|---|---|
| APPLIED, DRAFT | secondary |
| SCREENING, INTERVIEW, PENDING | outline |
| OFFER, PUBLISHED, APPROVED | default (primary) |
| HIRED | success rong (theme e ekta `--success` token add korbe) |
| REJECTED, CLOSED, WITHDRAWN | destructive ba muted |

## Layout
- Public: `Navbar` + page + `Footer`
- Dashboard (candidate/employer/admin): shadcn `sidebar` + top bar
- Mobile first. Table choto screen e card list hoye jabe ba scroll hobe.

## Prottek page e thakte hobe
- Loading state (`skeleton`)
- Empty state (icon + message + action)
- Error state (`alert` ba toast)
- Mobile ar desktop duto te check kora

## Component folder structure
```
src/components/
├── ui/        # shadcn (CLI generated, edit korbe na)
├── shared/    # StatusBadge, EmptyState, PageHeader, ConfirmDialog
└── layout/    # Navbar, Footer, DashboardSidebar
src/features/<feature>/components/   # feature er nijer component
```

## AI ke dewar rule (AGENTS.md e add koro)
```
- UI shudhu shadcn/ui diye. docs/UI-GUIDELINES.md follow korbe.
- Raw Tailwind diye button/input/card/modal banabe na. Age shadcn component dekho.
- Rong hardcode korbe na, theme token (bg-primary, text-muted-foreground) use korbe.
- shadcn component add korte `npx shadcn@latest add <name>` use korbe, ki add korbe age bolbe.
- src/components/ui er file edit korbe na.
- Onno UI library install korbe na.
```
