/* Listen / slow / copy buttons for every .phrasebook row, plus the optional
   sentence filter (#pbFind). Speech uses the voices installed on the device,
   so nothing here makes a network request. */
(function(){
  var rows=document.querySelectorAll(".phrasebook a");
  if(!rows.length) return;
  var synth=window.speechSynthesis;
  var REGION={en:"en-US",es:"es-ES",hi:"hi-IN",bn:"bn-IN",gu:"gu-IN",mr:"mr-IN",pa:"pa-IN",ta:"ta-IN",te:"te-IN",kn:"kn-IN",ml:"ml-IN",ur:"ur-PK"};
  var NAME={en:"English",es:"Spanish",hi:"Hindi",bn:"Bengali",gu:"Gujarati",mr:"Marathi",pa:"Punjabi",ta:"Tamil",te:"Telugu",kn:"Kannada",ml:"Malayalam",ur:"Urdu"};
  var ICON={
    play:'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500H4zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy:'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.500" stroke="currentColor" stroke-width="1.7"/><path d="M5 15H4.500A1.500 1.500 0 013 13.500v-9A1.500 1.500 0 014.500 3h9A1.500 1.500 0 0115 4.500V5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    done:'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var active=null, utter=null;

  function voices(){return synth?synth.getVoices():[];}
  /* Android reports "pa_IN", other browsers "pa-IN". */
  function voiceFor(code){
    var best=null;
    voices().forEach(function(v){
      var l=(v.lang||"").replace("_","-").toLowerCase();
      if(l===REGION[code].toLowerCase()) best=v;
      else if(!best&&l.split("-")[0]===code) best=v;
    });
    return best;
  }
  /* One message at a time, right under the row that was tapped. */
  function note(row,text){
    var old=document.querySelector(".pb-row + .pb-note"); if(old) old.remove();
    var n=document.createElement("p"); n.className="pb-note"; n.setAttribute("role","status");
    row.parentNode.insertBefore(n,row.nextSibling); n.textContent=text;
  }
  function noVoice(row,code){
    note(row,"This device has no "+NAME[code]+" voice, so it cannot read these aloud. Use the pronunciation in English letters, or add a "+NAME[code]+" voice in your phone or computer's text-to-speech settings.");
  }
  function stop(){
    utter=null;
    if(synth) synth.cancel();
    if(active){active.classList.remove("on");active=null;}
  }
  function play(btn,row,text,code,rate){
    var again=active===btn; stop(); if(again) return;
    if(!synth){note(row,"This browser cannot read text aloud. Try Chrome, Edge or Safari.");return;}
    var v=voiceFor(code);
    /* An empty list only means the browser has not loaded its voices yet. */
    if(!v&&voices().length){noVoice(row,code);return;}
    var u=new SpeechSynthesisUtterance(text);
    u.lang=REGION[code]; u.rate=rate; if(v) u.voice=v;
    u.onend=function(){if(utter===u) stop();};
    u.onerror=function(e){
      if(utter!==u) return;
      stop();
      if(e.error!=="canceled"&&e.error!=="interrupted") noVoice(row,code);
    };
    utter=u; active=btn; btn.classList.add("on"); synth.speak(u);
  }
  function button(label,html){
    var b=document.createElement("button");
    b.type="button"; b.innerHTML=html; b.setAttribute("aria-label",label); b.title=label;
    return b;
  }

  if(synth) synth.getVoices();
  Array.prototype.forEach.call(rows,function(a){
    var tr=a.querySelector(".tr"); if(!tr) return;
    var book=a.parentNode, code=(tr.getAttribute("lang")||"en").split("-")[0];
    if(!REGION[code]) return;
    var clone=tr.cloneNode(true), rm=clone.querySelector(".rm"); if(rm) rm.remove();
    var text=clone.textContent.trim();
    var row=document.createElement("div"); row.className="pb-row";
    if(a===book.firstElementChild) row.classList.add("pb-first");
    book.insertBefore(row,a); row.appendChild(a);
    var box=document.createElement("div"); box.className="pb-btns";
    var p=button("Listen: "+text,ICON.play), s=button("Listen slowly: "+text,"Slow"), c=button("Copy: "+text,ICON.copy);
    p.addEventListener("click",function(){play(p,row,text,code,1);});
    s.addEventListener("click",function(){play(s,row,text,code,0.55);});
    c.addEventListener("click",function(){
      if(!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function(){
        c.innerHTML=ICON.done; setTimeout(function(){c.innerHTML=ICON.copy;},1500);
      }).catch(function(){});
    });
    box.appendChild(p); box.appendChild(s); box.appendChild(c); row.appendChild(box);
  });
  window.addEventListener("pagehide",stop);

  var find=document.getElementById("pbFind");
  if(!find) return;
  var none=document.getElementById("pbNone");
  find.parentNode.hidden=false;
  find.addEventListener("input",function(){
    var msg=document.querySelector(".pb-row + .pb-note"); if(msg) msg.remove();
    var words=find.value.toLowerCase().split(/\s+/).filter(Boolean), total=0;
    Array.prototype.forEach.call(document.querySelectorAll(".sent"),function(sec){
      var shown=0;
      Array.prototype.forEach.call(sec.querySelectorAll(".pb-row"),function(r){
        var t=r.textContent.toLowerCase();
        var ok=words.every(function(w){return t.indexOf(w)>-1;});
        r.hidden=!ok; r.classList.toggle("pb-first",ok&&!shown); if(ok) shown++;
      });
      sec.hidden=!shown; total+=shown;
    });
    none.hidden=total>0;
  });
})();
