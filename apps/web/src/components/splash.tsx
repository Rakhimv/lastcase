/**
 * Заставка при первой загрузке — лупа над запросом.
 * На тёмно-коричневом фоне приглушённо лежит SQL-запрос, по строкам ползёт лупа:
 * под ней текст ярче и крупнее. Лупа останавливается на улике 'open' — слово
 * вспыхивает красным, и из этой точки лупа раскрывается во весь экран, показывая сайт.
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
  var start=performance.now(), done=false;
  function finish(){
    if(done) return; done=true;
    setTimeout(function(){
      // раскрываемся из того места, где остановилась лупа
      var r=el.querySelector(".sl-ring").getBoundingClientRect();
      el.style.setProperty("--hx", (r.left+r.width/2)+"px");
      el.style.setProperty("--hy", (r.top+r.height/2)+"px");
      el.classList.add("splash-out"); d.classList.remove("splash-on");
      setTimeout(function(){ el.classList.add("splash-gone"); }, 1000);
    }, Math.max(0, 2300-(performance.now()-start)));
  }
  if(document.readyState==="complete") finish(); else window.addEventListener("load", finish);
  setTimeout(finish, 6000);
})();`;

function Query() {
  return (
    <>
      <div className="sl-dim">-- архив дел LastCase</div>
      <div>
        <b>SELECT</b> suspect
      </div>
      <div>
        <b>FROM</b> evidence
      </div>
      <div>
        <b>WHERE</b> status = <span className="sl-clue">&apos;open&apos;</span>;
      </div>
    </>
  );
}

export function Splash() {
  return (
    <>
      <div id="splash" aria-hidden className="splash" suppressHydrationWarning>
        <div className="splash-ring" />
        <div className="splash-stage">
          <div className="sl-code">
            <Query />
          </div>
          {/* то, что видно через стекло: тот же запрос, ярче и крупнее */}
          <div className="sl-code sl-lit">
            <Query />
          </div>
          <div className="sl-ring" />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <noscript>
        <style>{"#splash{display:none}"}</style>
      </noscript>
    </>
  );
}
