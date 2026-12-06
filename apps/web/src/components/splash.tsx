/**
 * Заставка при первой загрузке — консоль запроса к архиву дел.
 * Строки SQL печатаются с той же подсветкой, что в редакторе дела; строка статуса
 * показывает, сколько картинок уже загрузилось. Когда всё готово, круг-«лупа»
 * раскрывается из центра и показывает сайт под заставкой.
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
  var st=document.getElementById("splash-status"), total=el.getAttribute("data-cases");
  var start=performance.now(), done=false, typed=false;
  setTimeout(function(){ typed=true; }, 1450);
  function tick(){
    if(done) return;
    if(typed && st){
      var imgs=[].slice.call(document.images), ok=imgs.filter(function(i){return i.complete}).length;
      st.textContent="-- поднимаем улики: "+ok+"/"+imgs.length;
    }
    requestAnimationFrame(tick);
  }
  function finish(){
    if(done) return; done=true;
    var wait=Math.max(0, 1500-(performance.now()-start));
    setTimeout(function(){
      var s=((performance.now()-start)/1000).toFixed(2);
      if(st){ st.className="q-ok"; st.textContent="✓ "+total+" rows · "+s+" s"; }
      setTimeout(function(){
        el.classList.add("splash-out"); d.classList.remove("splash-on");
        setTimeout(function(){ el.classList.add("splash-gone"); }, 1000);
      }, 520);
    }, wait);
  }
  requestAnimationFrame(tick);
  if(document.readyState==="complete") finish(); else window.addEventListener("load", finish);
  setTimeout(finish, 6000);
})();`;

/** Строка запроса: печатается посимвольно, начиная с delay (мс) */
function Line({ n, delay, children }: { n: number; delay: number; children: React.ReactNode }) {
  return (
    <div className="q-line" style={{ "--n": n, "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}

export function Splash({ cases }: { cases: number }) {
  return (
    <>
      <div id="splash" aria-hidden className="splash" data-cases={cases} suppressHydrationWarning>
        <div className="splash-ring" />
        <div className="splash-stage">
          <Line n={23} delay={150}>
            <span className="q-dim">-- LastCase · архив дел</span>
          </Line>
          <Line n={8} delay={480}>
            <span className="q-kw">SELECT</span> <span className="q-op">*</span>
          </Line>
          <Line n={10} delay={680}>
            <span className="q-kw">FROM</span> <span className="q-id">cases</span>
          </Line>
          <Line n={22} delay={900}>
            <span className="q-kw">WHERE</span> <span className="q-id">status</span> <span className="q-op">=</span>{" "}
            <span className="q-str">&apos;open&apos;</span>
            <span className="q-p">;</span>
            <i className="q-caret" />
          </Line>
          <p id="splash-status" className="q-status" suppressHydrationWarning>
            -- выполняю запрос…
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
