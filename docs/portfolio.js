(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const owner = "kadenm1";
  const angle = get("angle");

  function showRotation() {
    const degrees = Number(angle.value);
    const radians = degrees * Math.PI / 180;
    const one = Math.sin(radians / 2) ** 2;
    const x = (62 * Math.sin(radians)).toFixed(3);
    const y = (-62 * Math.cos(radians)).toFixed(3);
    get("angle-label").textContent = degrees + "°";
    [1 - one, one].forEach((probability, i) => {
      const label = (probability * 100).toFixed(1) + "%";
      get("p" + i).textContent = label;
      get("bar" + i).style.width = label;
    });
    get("state-line").setAttribute("d", "M0 0L" + x + " " + y);
    get("state-point").setAttribute("cx", x);
    get("state-point").setAttribute("cy", y);
  }
  angle.addEventListener("input", showRotation);
  showRotation();

  async function readJson(url) {
    const response = await fetch(url, {credentials: "omit", referrerPolicy: "no-referrer"});
    if (!response.ok) throw new Error("Portfolio data unavailable");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid portfolio data");
    return rows;
  }
  function repoUrl(name) {
    return "https://github.com/" + owner + "/" + name;
  }
  function eligible(name) {
    return typeof name === "string" && /^[a-z\d_.-]{1,100}$/i.test(name) &&
      ![".", "..", owner, "quant-learning-journal", ".github"].includes(name.toLowerCase()) &&
      !/novus|cybersecurity|cyber-learning/i.test(name);
  }
  async function publicRepos() {
    const rows = [];
    for (let page = 1; ; page++) {
      const batch = await readJson("https://api.github.com/users/" + owner +
        "/repos?type=owner&sort=updated&direction=desc&per_page=100&page=" + page);
      rows.push(...batch.filter(repo => repo.owner?.login?.toLowerCase() === owner &&
        !repo.private && !repo.fork && !repo.archived && eligible(repo.name) &&
        !repo.topics?.includes("portfolio-hidden")));
      if (batch.length < 100) return rows;
    }
  }
  async function showProjects() {
    const [stored, live] = await Promise.allSettled([readJson("projects.json"), publicRepos()]);
    const notes = new Map();
    if (stored.status === "fulfilled") {
      stored.value.filter(item => item && eligible(item.name) && item.url === repoUrl(item.name))
        .forEach(item => notes.set(item.name.toLowerCase(), item));
    }
    const projects = live.status === "fulfilled"
      ? live.value.map(repo => ({name: repo.name, summary: notes.get(repo.name.toLowerCase())?.summary || repo.description || ""}))
      : Array.from(notes.values());
    if (!projects.length) return;
    const list = get("project-list");
    list.replaceChildren();
    for (const project of projects) {
      const item = document.createElement("article");
      const heading = document.createElement("h3");
      const link = document.createElement("a");
      item.className = "item";
      link.href = repoUrl(project.name);
      link.textContent = project.name;
      heading.append(link);
      item.append(heading);
      if (typeof project.summary === "string" && project.summary) {
        const paragraph = document.createElement("p");
        paragraph.textContent = project.summary;
        item.append(paragraph);
      }
      list.append(item);
    }
  }
  showProjects();
})();
