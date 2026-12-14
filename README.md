# Morocco Salary Map

What people earn in Morocco, across **all kinds of jobs** (not only tech): 97 salary figures for 91 roles, 19 sectors and 18 cities, from 6 public sources. Every number shows where it came from, whether it is gross pay, net pay or a job seeker's expectation, and how much to trust it.

Visitors can also add their own salary anonymously. A city shows a community median only once it has at least 3 answers.

**Stack:** Laravel 13 (API) · React 19 + TypeScript + Vite · GSAP 3 (ScrollTrigger) · MySQL 8.4 · nginx · Docker Compose. Everything is free and runs on your own machine.

## Run it

Needs only [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env          # then put real values in .env (see below)
docker compose up -d --build
```

Open http://localhost:8080. On first start the API creates the tables and loads the data.

`.env` needs three values:

| Key | What to put |
| --- | --- |
| `APP_KEY` | `base64:` followed by 32 random bytes in base64, e.g. `openssl rand -base64 32` |
| `DB_PASSWORD` | any password for the app's MySQL user |
| `DB_ROOT_PASSWORD` | any password for MySQL root |

Optional database browser: `docker compose --profile tools up -d`, then http://localhost:8081.

### Frontend development

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, /api is proxied to the Docker stack on :8080
```

Add `?static` to the URL to skip animations (also applied automatically for visitors who prefer reduced motion).

## How it fits together

```
browser ──► web (nginx :8080) ──► static React build
                     │
                     └── /api/* ──► api (Laravel on PHP-FPM) ──► db (MySQL 8.4)
```

| Endpoint | Returns |
| --- | --- |
| `GET /api/overview` | headline stats, pay by age group, sources, counts |
| `GET /api/sectors` | sector ranges from each source |
| `GET /api/benchmarks` | every role figure, with its sector and source |
| `GET /api/cities` | cities, their difference from the national average, an estimated pay range, and community submissions |
| `POST /api/submissions` | add a salary: `role`, `sector`, `city`, `experience_years`, `monthly_gross` |

Submissions are validated, limited to 5 a minute and 20 a day per address, and have a hidden honeypot field against bots. No IP address, name or email is stored.

## The data

All reference data lives in [`backend/database/data/salary-data.json`](backend/database/data/salary-data.json) and is loaded into the database whenever the file has changed (visitor submissions are kept). To update a figure:

1. Edit the JSON and run `docker compose restart api`.
2. Run `npm run snapshot` in `frontend/` and commit `frontend/src/data/snapshot.json`. The page draws from this saved copy before the API answers, so it opens instantly even when the online API is asleep.

| Source | What it gives | Basis | Reliability |
| --- | --- | --- | --- |
| [SMIG decree 2.25.983](https://www.upsilon-consulting.com/en/smig-smag-minimum-wage-morocco/) | minimum wage: 17.92 MAD/hour, 3,429 MAD/month | gross | high (official) |
| [Finance Bill 2026 HR report](https://h24info.ma/?p=956615) | average civil servant pay: 10,600 MAD | net | high (official) |
| [Paylab Morocco](https://www.paylab.com/ma/salaries-in-country?lang=en) | national average and spread, gender gap, pay by age, top and bottom roles | gross | medium (large survey) |
| [Jobsquare](https://www.jobsquare.ma/blog/salaires-maroc-par-secteur-metier-2026/) | salary expectations from about 7,500 CVs, by sector and role | expectation | medium (large survey) |
| [Africarrières](https://africarrieres.com/maroc/en/guide/marche-emploi/grille-salaires) | indicative ranges for 28 roles | not stated | low (AI-assisted page, no survey cited) |
| [LesAfriques](https://lesafriques.com/en/2026/06/average-salary-in-morocco-in-2026-figures-cities-and-sectors/) | sector ranges and city differences from the national average | not stated | low (no survey cited) |

Things to know:

- **Sources measure different things.** Gross pay, net pay and what job seekers ask for are shown separately and never mixed into one number.
- **No public source gives pay by city in MAD.** City figures are our estimate: the Paylab national average moved by the city's published difference. The site labels them as estimates.
- Low-reliability figures are drawn with a striped bar.

## Put it online (free)

Three free services, no bank card:

| Part | Host | Free plan limits |
| --- | --- | --- |
| The page | GitHub Pages | public repositories only |
| The API | [Render](https://render.com) | sleeps after 15 idle minutes and takes about a minute to wake; 750 hours a month |
| The database | [TiDB Cloud](https://tidbcloud.com) Starter, MySQL-compatible | 5 GiB, plus a monthly request allowance; slows down rather than charging if it runs out |

The page opens instantly even while the API sleeps: it draws from its saved copy of the published figures, then swaps in live data, including visitor medians, once the API wakes. A visitor who sends a salary while the API sleeps is told it is starting up.

**1. Database (TiDB Cloud).** Sign up, create a free **Starter** cluster in AWS Frankfurt (eu-central-1), the closest region to Morocco, and open **Connect**. Note the host, port (4000), user and password. It uses the cluster's ready-made `test` database.

**2. API (Render).** Sign in with GitHub, choose **New > Blueprint** and pick this repository. Render reads [`render.yaml`](render.yaml), then asks for `DB_HOST`, `DB_USERNAME` and `DB_PASSWORD` from step 1. The first deploy creates the tables and loads the data. Copy the service address, for example `https://morocco-salary-map-api.onrender.com`, and check that `/api/overview` on it answers.

**3. Page (GitHub Pages).** In the repository settings:

- **Pages:** set **Source** to **GitHub Actions**.
- **Secrets and variables > Actions > Variables:** add `API_URL` = the Render address plus `/api`.

Then run **Actions > Publish the page > Run workflow**. Later pushes that change `frontend/` publish by themselves. The site is at `https://yahia-raki-fullstack.github.io/morocco-salary-map/`.

If the page moves to another address, update `CORS_ALLOWED_ORIGINS` in Render so the API keeps accepting calls from it.

## Project layout

```
backend/    Laravel API: migrations, models, seeder, controllers, routes/api.php
frontend/   React app: src/components (Hero, CityMap, RoleExplorer, SectorChart, AgeCurve, SubmitForm, Sources)
docker/     Dockerfiles for api (PHP-FPM) and web (nginx + React build); render/ is the one-container API for Render
docker-compose.yml
```

Built by Yahia Raki.
