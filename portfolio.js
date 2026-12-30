const avatar = document.querySelector("#avatar");
const hint = avatar.querySelector(".hint");
const clock = document.querySelector("#clock");
const fmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
function tick() {
  clock.textContent = fmt.format(new Date()) + " IST";
}
tick();
setInterval(tick, 30000);
avatar.onclick = () => {
  const wave = avatar.getAttribute("aria-pressed") !== "true";
  avatar.setAttribute("aria-pressed", String(wave));
  hint.firstChild.textContent = wave ? "Hey there! " : "Say hi! ";
  window.open("mailto:aakashdas007@gmail.com", "_blank", "noopener");
};
const allow = matchMedia(
  "(pointer:fine) and (prefers-reduced-motion:no-preference)",
);
document.querySelectorAll(".stage, article").forEach((el) => {
  el.onpointermove = (e) => {
    if (!allow.matches) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty(
      "--rx",
      (0.5 - (e.clientY - b.top) / b.height) * 9 + "deg",
    );
    el.style.setProperty(
      "--ry",
      ((e.clientX - b.left) / b.width - 0.5) * 13 + "deg",
    );
  };
  el.onpointerleave = () => {
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
  };
});
const redirects = {
  tools: "tools",
  games: "games",
  outputs: "outputs",
  emi: "emi",
  resume: "resume",
};
const old = location.hash.slice(1);
if (Object.hasOwn(redirects, old)) location.replace("lab.html#" + old);
// Play two short greetings when the biography enters the viewport.
const mini = document.querySelector(".mini");
const quiet = matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !quiet.matches) {
  const greet = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      greet.disconnect();
      const img = new Image();
      img.alt = "";
      img.onload = () => {
        if (quiet.matches) return;
        mini.append(img);
        setTimeout(() => img.remove(), 2880);
      };
      img.src = "assets/hello.webp?v=2";
    },
    { threshold: 0.4 },
  );
  greet.observe(mini);
}
