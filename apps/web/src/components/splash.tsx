/**
 * Заставка при первой загрузке: держится, пока грузятся картинки и шрифты.
 * Рендерится на сервере и управляется маленьким inline-скриптом — так она видна
 * с первого кадра, ещё до загрузки JS. В рамках вкладки показывается один раз.
 * Узел не удаляем, а прячем классом: иначе React не сойдётся при гидрации.
 */
const SCRIPT = `(function(){
  var d=document.documentElement, el=document.getElementById("splash");
  if(!el) return;
  try{ if(sessionStorage.getItem("lc-splash")){ el.classList.add("splash-gone"); return; } sessionStorage.setItem("lc-splash","1"); }catch(e){}
  d.classList.add("splash-on");
  var bar=document.getElementById("splash-bar"), start=Date.now(), done=false, shown=0;
  function progress(){
    var imgs=[].slice.call(document.images), ok=imgs.filter(function(i){return i.complete}).length;
    var p=imgs.length? ok/imgs.length : 0.3;
    shown=Math.max(shown, Math.min(p, 0.95));
    if(bar) bar.style.transform="scaleX("+shown+")";
    if(!done) requestAnimationFrame(progress);
  }
  function finish(){
    if(done) return; done=true;
    if(bar) bar.style.transform="scaleX(1)";
    // даём доиграть появление логотипа
    setTimeout(function(){
      el.classList.add("splash-out"); d.classList.remove("splash-on");
      setTimeout(function(){ el.classList.add("splash-gone"); }, 700);
    }, Math.max(0, 1500-(Date.now()-start)));
  }
  requestAnimationFrame(progress);
  if(document.readyState==="complete") finish(); else window.addEventListener("load", finish);
  setTimeout(finish, 5000);
})();`;

export function Splash() {
  return (
    <>
      <div id="splash" aria-hidden className="splash" suppressHydrationWarning>
        <div className="splash-lamp" />
        <div className="splash-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-mark.webp" alt="" width={160} height={133} className="splash-mark" fetchPriority="high" />
          <div className="splash-word">
            {"Last".split("").map((ch, i) => (
              <span key={i} style={{ animationDelay: `${0.55 + i * 0.07}s` }}>{ch}</span>
            ))}
            {"Case".split("").map((ch, i) => (
              <span key={i} className="text-red" style={{ animationDelay: `${0.83 + i * 0.07}s` }}>{ch}</span>
            ))}
          </div>
          <div className="splash-track">
            <i id="splash-bar" suppressHydrationWarning />
          </div>
          <p className="splash-note">Поднимаем материалы дела…</p>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <noscript>
        <style>{"#splash{display:none}"}</style>
      </noscript>
    </>
  );
}
