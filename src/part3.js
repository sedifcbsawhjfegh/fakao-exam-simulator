
/* ================= 全局状态 ================= */
var DATA = window.EXAM_DATA || { papers: [], laws: [], docs: {} };

var STATE = {
  mode: null, paperKey: null, paper: null,
  startAt: null, endAt: null, durationSec: 0,
  timerId: null, tenMinShown: false, autoSubmitted: false, submitStep: 0,
  cand: { name: '张三', sfz: '110101199001010015', zh: '12345678', seat: '第 12 考场 · 第 08 座位', school: '示例考点 · 某某中学' },
  answers: {}, marked: {}, currentIdx: 0,
  subjAnswers: {}, importedPaper: null,
  fontSize: 15, flash: {}, leaveTipShown: false, draftTipShown: false
};

function $id(id){ return document.getElementById(id); }
function $(id){ return document.getElementById(id); }
function qsa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function escHtml(s){ return String(s===''||s===null||s===undefined?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fmtSec(s){ s=Math.max(0,Math.floor(s)); var h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sec=s%60; return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0'); }
function showPage(id){ qsa('.page').forEach(function(p){ p.classList.remove('active'); }); var p=$id(id); if(p) p.classList.add('active'); window.scrollTo(0,0); }
function stopTimer(){ if(STATE.timerId){ clearInterval(STATE.timerId); STATE.timerId=null; } }