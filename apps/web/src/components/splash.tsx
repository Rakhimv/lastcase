/**
 * Заставка при первой загрузке — «сканирование улики».
 * Красная линия сканера проходит через логотип и проявляет его, затем
 * круг-«лупа» раскрывается из центра и показывает сайт под заставкой.
 *
 * Рендерится на сервере и управляется маленьким inline-скриптом — видна
 * с первого кадра, ещё до загрузки JS. В рамках вкладки показывается один раз.
 * Узел не удаляем, а прячем классом: иначе React не сойдётся при гидрации.
 */
const SCRIPT = `(function(){
  var d=document.documentElement, el=document.getElementById("splash");
  if(!el) return;
  try{ if(sessionStorage.getItem("lc-splash")){ el.classList.add("splash-gone"); return; } sessionStorage.setItem("lc-splash","1"); }catch(e){}
  d.classList.add("splash-on");
  var start=Date.now(), done=false;
  function finish(){
    if(done) return; done=true;
    // даём скану доиграть, потом раскрываем сайт
    setTimeout(function(){
      el.classList.add("splash-out"); d.classList.remove("splash-on");
      setTimeout(function(){ el.classList.add("splash-gone"); }, 1000);
    }, Math.max(0, 1550-(Date.now()-start)));
  }
  if(document.readyState==="complete") finish(); else window.addEventListener("load", finish);
  setTimeout(finish, 5000);
})();`;

export function Splash() {
  return (
    <>
      <div id="splash" aria-hidden className="splash" suppressHydrationWarning>
        <div className="splash-ring" />
        <div className="splash-stage">
          <div className="splash-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/logo-wide.webp" alt="" width={737} height={200} fetchPriority="high" />
            <i className="splash-scan" />
          </div>
          <p className="splash-caption">
            <b /> Доступ к материалам открыт
          </p>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <noscript>
        <style>{"#splash{display:none}"}</style>
      </noscript>
    </>
  );
}
