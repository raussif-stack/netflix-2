(() => {
  const intro = document.getElementById("cinematicIntro");
  if (!intro) return;
  const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduzirMovimento) { intro.remove(); return; }
  document.body.classList.add("intro-active");
  const encerrar = () => {
    if (!intro.isConnected) return;
    intro.classList.add("is-leaving");
    window.setTimeout(() => {
      intro.remove();
      document.body.classList.remove("intro-active");
    }, 580);
  };
  // A abertura dura aproximadamente 4 segundos e não bloqueia a navegação depois disso.
  window.setTimeout(encerrar, 4050);
})();
