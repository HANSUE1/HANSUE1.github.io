// GitHub contributions graph under the profile card, and the live public-repo count in the hero stats.
(() => {
  // GitHub contributions: the year comes from GitHub's calendar (as JSON, since the ghchart image tells browsers to keep
  // it for a day, so that image is only the fallback). The calendar stops at today's UTC date but files commits under
  // the committer's own date, so anything committed after midnight here stays off it until 8am. The last few days are
  // therefore topped up from the live commits API, in the owner's time zone.
  const GITHUB_USER = 'HANSUE1';
  const GITHUB_TIME_ZONE = 'Asia/Manila';
  const GITHUB_RECENT_DAYS = 3;

  const getJson = async (url) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(url + ' returned ' + response.status);
    return response.json();
  };

  // Keeps a result for ten minutes, so moving around the site doesn't spend GitHub's 60 requests an hour.
  const remembered = async (key, load) => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved && Date.now() - saved.at < 6e5) return saved.value;
    } catch {}
    const value = await load();
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), value })); } catch {}
    return value;
  };

  // Making a formatter costs far more than using it, and the graph prints about a hundred dates: each is made once, when first needed.
  const formatters = {};
  const print = (when, locale, options) => (formatters[locale + JSON.stringify(options)] ??= new Intl.DateTimeFormat(locale, options)).format(new Date(when));
  const ownerDate = (when) => print(when, 'en-CA', { timeZone: GITHUB_TIME_ZONE }); // YYYY-MM-DD
  // Dates are calendar days, so read and print them in UTC or they shift a day in some time zones.
  const monthOf = (date) => print(date, 'en-US', { timeZone: 'UTC', month: 'short' });
  const dayOf = (date) => print(date, 'en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
  const fullDayOf = (date) => print(date, 'en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  const nextDate = (date) => new Date(Date.parse(date + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);

  // Commits per day across recently pushed repos, and how many public repos there are. Default branches and non-forks
  // only, as GitHub itself counts them.
  const fetchRecentWork = async () => {
    const since = new Date(Date.now() - GITHUB_RECENT_DAYS * 864e5).toISOString();
    const repos = await getJson('https://api.github.com/users/' + GITHUB_USER + '/repos?sort=pushed&per_page=100');
    const own = repos.filter((repo) => !repo.fork);
    const active = own.filter((repo) => repo.pushed_at >= since);
    const lists = await Promise.all(active.map((repo) => getJson('https://api.github.com/repos/' + repo.full_name + '/commits?per_page=100&author=' + GITHUB_USER + '&since=' + since)));
    const counts = {};
    lists.flat().forEach(({ commit }) => {
      const day = ownerDate(commit.author.date);
      counts[day] = (counts[day] || 0) + 1;
    });
    return { counts, repoCount: own.length };
  };

  // Adds the days the calendar hasn't reached, then keeps the higher count per day: the calendar also counts issues and
  // pull requests, and taking the higher rather than the sum means nothing doubles once GitHub catches up.
  const withRecentCommits = (calendar, recent) => {
    const days = [...calendar];
    const today = ownerDate(Date.now());
    for (let date = nextDate(days.at(-1).date); date <= today; date = nextDate(date)) days.push({ date, count: 0, level: 0 });
    // GitHub's shading is relative to the year's busiest days, so reuse the level of days with a similar count.
    const levelFor = (count) => Math.max(1, ...calendar.filter((day) => day.count <= count).map((day) => day.level));
    return days.map((day) => {
      const count = recent[day.date] || 0;
      return count > day.count ? { ...day, count, level: levelFor(count) } : day;
    });
  };

  // The graph previews the last two months and this one. The days still to come stay as blanks, so its shape holds all month.
  const recentMonths = (days) => {
    const [year, month] = ownerDate(Date.now()).split('-').map(Number);
    const isoDate = (monthIndex, day) => new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
    const from = isoDate(month - 3, 1);
    const to = isoDate(month, 0);
    const shown = days.filter((day) => day.date >= from);
    for (let date = nextDate(shown.at(-1).date); date <= to; date = nextDate(date)) shown.push({ date, count: 0, level: 'none' });
    return shown;
  };

  const renderGithubGraph = (graph, days) => {
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    };
    const plural = (count) => count + (count === 1 ? ' contribution' : ' contributions');

    const firstRow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
    const weeks = Math.ceil((firstRow + days.length) / 7);
    const cells = make('span', 'github-cells');
    const months = make('span', 'github-months');
    graph.style.setProperty('--weeks', weeks);

    days.forEach((day, i) => {
      const cell = make('span', 'github-cell');
      cell.dataset.level = day.level;
      if (day.level !== 'none') cell.dataset.tip = plural(day.count) + ' on ' + fullDayOf(day.date);
      if (i === 0) cell.style.gridRowStart = firstRow + 1;
      cells.append(cell);

      // Label each month over the week it starts in.
      if (day.date.endsWith('-01')) {
        const label = make('span', '', monthOf(day.date));
        label.style.gridColumnStart = Math.floor((firstRow + i) / 7) + 1;
        months.append(label);
      }
    });

    const total = days.reduce((sum, day) => sum + day.count, 0);
    const latest = days.findLast((day) => day.count > 0);
    const range = monthOf(days[0].date) + '–' + monthOf(days.at(-1).date);
    const summary = plural(total) + ' in ' + range + (latest ? ', latest ' + dayOf(latest.date) : '');
    const caption = make('span', '', summary);
    const legend = make('span', 'github-legend');
    legend.setAttribute('aria-hidden', 'true');
    legend.append(make('span', '', 'Less'));
    [0, 1, 2, 3, 4].forEach((level) => {
      const swatch = make('span', 'github-cell');
      swatch.dataset.level = level;
      legend.append(swatch);
    });
    legend.append(make('span', '', 'More'));
    const foot = make('span', 'github-foot');
    foot.append(caption, legend);

    // The caption doubles as the hover readout, so nothing can spill past the edge of the narrow column.
    cells.addEventListener('mouseover', ({ target }) => { caption.textContent = target.dataset.tip || summary; });
    cells.addEventListener('mouseleave', () => { caption.textContent = summary; });
    cells.setAttribute('aria-hidden', 'true');
    months.setAttribute('aria-hidden', 'true');
    graph.replaceChildren(months, cells, foot);
  };

  const loadGithubGraph = async (graph) => {
    try {
      // Commits are only a top-up: if they fail (say GitHub's 60 requests an hour per visitor), show the calendar alone.
      const { days, repoCount } = await remembered('github-work', async () => {
        const [{ contributions }, recent] = await Promise.all([
          getJson('https://github-contributions-api.jogruber.de/v4/' + GITHUB_USER + '?y=last'),
          fetchRecentWork().catch(() => null)
        ]);
        return {
          days: recentMonths(recent ? withRecentCommits(contributions, recent.counts) : contributions),
          repoCount: recent?.repoCount
        };
      });
      renderGithubGraph(graph, days);
      const stat = document.querySelector('#repo-count');
      if (stat && repoCount) stat.textContent = repoCount;
    } catch {
      // The date in the URL gets round the image's day-long browser cache. If this fails too, drop the block.
      const image = new Image(663, 104);
      image.alt = 'GitHub contribution graph for ' + GITHUB_USER;
      image.onerror = () => graph.closest('a').remove();
      image.src = 'https://ghchart.rshah.org/' + GITHUB_USER + '?d=' + new Date().toISOString().slice(0, 10);
      graph.replaceChildren(image);
    }
  };

  // Not before the visitor gets near it: the page has enough to do while it opens.
  const graph = document.querySelector('#github-graph');
  if (graph) {
    new IntersectionObserver(([{ isIntersecting }], observer) => {
      if (!isIntersecting) return;
      observer.disconnect();
      loadGithubGraph(graph);
    }, { rootMargin: '150% 0px' }).observe(graph);
  }
})();
