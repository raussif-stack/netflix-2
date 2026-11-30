(() => {
  const iniciarIntro = () => {
    const intro = document.getElementById("cinematicIntro");
    if (!intro) return;

    const reduzirMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.body.classList.add("intro-active");
    window.Netflix2CinematicAudio?.play("main");

    if (reduzirMovimento) {
      intro.classList.add("intro-reduced-motion");
    }

    let encerrada = false;
    const encerrar = () => {
      if (encerrada || !intro.isConnected) return;
      encerrada = true;
      intro.classList.add("is-leaving");
      window.setTimeout(() => {
        intro.remove();
        document.body.classList.remove("intro-active");
      }, reduzirMovimento ? 180 : 620);
    };

    // Mantém a abertura acessível: com movimento reduzido, mostra a marca sem efeitos intensos.
    window.setTimeout(encerrar, reduzirMovimento ? 1350 : 4550);
    intro.addEventListener("click", encerrar, { once: true });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") encerrar();
    }, { once: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarIntro, { once: true });
  } else {
    iniciarIntro();
  }
})();