# 50-Year Investing Simulator

A static, classroom-friendly stock market simulation. Students play through 50
years of investing decisions, allocating 100% of their portfolio each year
across cash, bonds, a broad market index ETF, sector ETFs, and individual
fictional stocks. The goal is for students to discover that buying and holding
a diversified index is usually more reliable than chasing individual winners.

Runs entirely in the browser — no backend, no database, no login.

## Files

- `index.html` – the page
- `style.css` – styling
- `script.js` – game logic
- `student-handout.md` – companion handout to copy into a Google Doc

## Local preview

Open `index.html` in any modern browser. That's it.

## Publishing to GitHub Pages

1. Create a new GitHub repository (for example, `investing-simulator`).
2. Upload these files (`index.html`, `style.css`, `script.js`, plus the
   handout if you want) to the repo's root.
3. In the repo, go to **Settings → Pages**.
4. Under **Source**, select **Deploy from a branch**, choose the `main`
   branch and the `/ (root)` folder, then click **Save**.
5. Wait ~1 minute. GitHub will give you a URL like
   `https://yourusername.github.io/investing-simulator/`.
6. Share that URL with your students.

## Companion student handout

`student-handout.md` is written in plain Markdown so you can paste it into a
new Google Doc and keep formatting (headings, table, checkboxes). It gives
students a place to write their answers, track their strategy, and includes a
submission checklist.

## How the simulation works (for the teacher)

Each year the game generates a single market factor (mean ~5%, std ~13%, with
a small chance of an extreme shock). Each asset's annual return is then:

```
return = drift + beta * market_factor + idiosyncratic_noise
```

The numbers are tuned so that, on average:

- **Cash** is barely above zero
- **Bonds** are stable and modest
- **The broad-market index ETF** is the strongest "boring" long-term option
- **Sector ETFs** are decent but more volatile
- **Individual stocks** have higher variance and a slightly worse expected
  compounded return than the index

Students who happen to pick a winning stock can absolutely beat the index
(this is part of the lesson — luck looks like skill). But across the whole
class, the index strategy will usually finish near the top while heavy
swing-trading produces wide outcomes — including some big losses.

The investments use fictional names and industries (e.g., *Lumen Tech Sector
ETF*, *Nyx Systems*, *Pyrelight Energy*) so students cannot map them onto real
historical winners or losers.
